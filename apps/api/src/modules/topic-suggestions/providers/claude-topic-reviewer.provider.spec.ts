import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { APIError } from '@anthropic-ai/sdk';
import type {
  Message,
  ServerToolUseBlock,
  TextBlock,
} from '@anthropic-ai/sdk/resources/messages/messages';
import type { AnthropicConfig } from '../../../config/anthropic.config';
import type { TopicReviewConfig } from '../../../config/topic-review.config';
import {
  TopicReviewApiError,
  TopicReviewConfigError,
  TopicReviewParseError,
} from '../errors';
import type { ReviewTopicsInput } from '../interfaces/topic-reviewer.interface';
import {
  ANTHROPIC_PRICING,
  WEB_SEARCH_COST_USD,
} from './anthropic-pricing.constants';
import {
  buildReviewPrompt,
  ClaudeTopicReviewer,
} from './claude-topic-reviewer.provider';

type ReviewerConfigMap = {
  anthropic: AnthropicConfig;
  topicReview: TopicReviewConfig;
};

type ConfigServiceMock = {
  get: jest.Mock<AnthropicConfig | TopicReviewConfig, [string, { infer: true }]>;
};

type ReviewMessageRequest = {
  model: string;
  max_tokens: number;
  tools: [{ type: 'web_search_20250305'; name: 'web_search' }];
  system: string;
  messages: [{ role: 'user'; content: string }];
};

type AnthropicClientMock = {
  messages: {
    create: jest.Mock<Promise<Message>, [ReviewMessageRequest]>;
  };
};

const buildConfigServiceMock = (
  overrides: Partial<ReviewerConfigMap> = {},
): ConfigServiceMock => {
  const config: ReviewerConfigMap = {
    anthropic: {
      apiKey: 'test-anthropic-key',
      model: 'claude-sonnet-4-5',
    },
    topicReview: {
      webSearchEnabled: true,
      lookbackHours: 48,
      suggestionTtlHours: 48,
      cronExpression: '0 6 * * *',
      cronEnabled: true,
    },
    ...overrides,
  };

  return {
    get: jest.fn((key: string, _options: { infer: true }) => {
      if (key === 'anthropic') {
        return config.anthropic;
      }

      return config.topicReview;
    }),
  };
};

const buildAnthropicClientMock = (): AnthropicClientMock => ({
  messages: {
    create: jest.fn<Promise<Message>, [ReviewMessageRequest]>(),
  },
});

const buildTextBlock = (text: string): TextBlock => ({
  type: 'text',
  text,
  citations: null,
});

const buildWebSearchBlock = (toolId: string): ServerToolUseBlock => ({
  id: toolId,
  type: 'server_tool_use',
  name: 'web_search',
  input: {},
  caller: {
    tool_id: toolId,
    type: 'code_execution_20250825',
  },
});

const buildMessage = (
  content: Message['content'],
  inputTokens: number,
  outputTokens: number,
): Message => ({
  id: 'msg_test_1',
  container: null,
  content,
  model: 'claude-sonnet-4-5',
  role: 'assistant',
  stop_details: null,
  stop_reason: 'end_turn',
  stop_sequence: null,
  type: 'message',
  usage: {
    cache_creation: null,
    cache_creation_input_tokens: null,
    cache_read_input_tokens: null,
    inference_geo: null,
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    server_tool_use: null,
    service_tier: 'standard',
  },
});

const buildReviewInput = (): ReviewTopicsInput => ({
  categorySlug: 'physics',
  categoryNameUk: 'Фізика',
  categoryDescription: 'Останні відкриття у фізиці високих енергій',
  promptHints: 'Фокус на експериментах та великих міжнародних колабораціях.',
  suggestionsCount: 4,
  recentTitlesUk: ['Нейтрино з глибокого космосу', 'Квантова телепортація в чипі'],
  lookbackHours: 48,
});

describe('ClaudeTopicReviewer', () => {
  let configService: ConfigServiceMock;
  let client: AnthropicClientMock;

  beforeEach(() => {
    jest.restoreAllMocks();
    configService = buildConfigServiceMock();
    client = buildAnthropicClientMock();
  });

  it('returns parsed suggestions and calculated usage on success', async () => {
    client.messages.create.mockResolvedValueOnce(
      buildMessage(
        [
          buildWebSearchBlock('tool-1'),
          buildWebSearchBlock('tool-2'),
          buildTextBlock(
            JSON.stringify({
              suggestions: [
                {
                  title_uk: 'Новий стан матерії в надпровіднику',
                summary_uk: 'Перший опис. Другий опис.',
                sources: [{ url: 'https://example.com/1', title: 'Source 1' }],
                reasoning: 'Important breakthrough.',
              },
              {
                title_uk: 'Гравітаційні хвилі з нової системи',
                summary_uk: 'Перший опис. Другий опис.',
                sources: [{ url: 'https://example.com/2', title: 'Source 2' }],
                reasoning: 'Relevant for astrophysics.',
              },
              {
                title_uk: 'Квантовий сенсор для космічних місій',
                summary_uk: 'Перший опис. Другий опис.',
                sources: [{ url: 'https://example.com/3', title: 'Source 3' }],
                reasoning: 'High impact instrumentation.',
              },
              {
                title_uk: 'Нові дані про темну матерію',
                summary_uk: 'Перший опис. Другий опис.',
                sources: [{ url: 'https://example.com/4', title: 'Source 4' }],
                reasoning: 'Strong community interest.',
                },
              ],
            }),
          ),
        ],
        1500,
        800,
      ),
    );

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );
    const result = await reviewer.reviewTopics(buildReviewInput());
    const expectedCost =
      Number(
        (
          (1500 / 1_000_000) * ANTHROPIC_PRICING['claude-sonnet-4-5'].input +
          (800 / 1_000_000) * ANTHROPIC_PRICING['claude-sonnet-4-5'].output +
          2 * WEB_SEARCH_COST_USD
        ).toFixed(6),
      );
    const createCall = client.messages.create.mock.calls[0]?.[0];

    expect(result.suggestions).toHaveLength(4);
    expect(result.usage.webSearchCount).toBe(2);
    expect(result.usage.estimatedCostUsd).toBe(expectedCost);
    expect(createCall).toEqual(
      expect.objectContaining({
        model: 'claude-sonnet-4-5',
        max_tokens: 4096,
        tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      }),
    );
    expect(createCall).toEqual(
      expect.objectContaining({
        messages: [
          expect.objectContaining({
            role: 'user',
            content: expect.stringContaining('Фізика'),
          }),
        ],
        system: expect.stringContaining('48 hours'),
      }),
    );
    expect(createCall).toEqual(
      expect.objectContaining({
        messages: [
          expect.objectContaining({
            content: expect.stringContaining('- Нейтрино з глибокого космосу'),
          }),
        ],
      }),
    );
  });

  it('parses JSON wrapped in markdown code fences', async () => {
    client.messages.create.mockResolvedValueOnce(
      buildMessage(
        [
          buildTextBlock(
            [
            '```json',
            '{"suggestions":[{"title_uk":"Тема","summary_uk":"Опис.","sources":[{"url":"https://example.com","title":"Source"}],"reasoning":"Why it matters"}]}',
            '```',
            ].join('\n'),
          ),
        ],
        10,
        10,
      ),
    );

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );
    const result = await reviewer.reviewTopics(buildReviewInput());

    expect(result.suggestions).toHaveLength(1);
    expect(result.suggestions[0]?.titleUk).toBe('Тема');
  });

  it('extracts JSON when commentary surrounds it', async () => {
    client.messages.create.mockResolvedValueOnce(
      buildMessage(
        [
          buildTextBlock(
            [
            'I found several relevant topics.',
            '{"suggestions":[{"title_uk":"Тема","summary_uk":"Опис.","sources":[{"url":"https://example.com","title":"Source"}],"reasoning":"Why it matters"}]}',
            'Done.',
            ].join('\n'),
          ),
        ],
        10,
        10,
      ),
    );

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );
    const result = await reviewer.reviewTopics(buildReviewInput());

    expect(result.suggestions).toHaveLength(1);
  });

  it('throws TopicReviewParseError when response is not valid JSON', async () => {
    client.messages.create.mockResolvedValueOnce(
      buildMessage([buildTextBlock('not valid json')], 10, 10),
    );

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );

    const reviewPromise = reviewer.reviewTopics(buildReviewInput());

    await expect(reviewPromise).rejects.toMatchObject({
      rawText: 'not valid json',
    });
    await expect(reviewPromise).rejects.toBeInstanceOf(TopicReviewParseError);
  });

  it('throws TopicReviewParseError when JSON schema is invalid', async () => {
    client.messages.create.mockResolvedValueOnce(
      buildMessage(
        [
          buildTextBlock(
            JSON.stringify({
              suggestions: [
                {
                  summary_uk: 'Опис.',
                  sources: [{ url: 'https://example.com', title: 'Source' }],
                },
              ],
            }),
          ),
        ],
        10,
        10,
      ),
    );

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );

    await expect(reviewer.reviewTopics(buildReviewInput())).rejects.toBeInstanceOf(
      TopicReviewParseError,
    );
  });

  it('throws TopicReviewApiError when Anthropic request fails', async () => {
    client.messages.create.mockRejectedValueOnce(new Error('upstream failed'));

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );

    await expect(reviewer.reviewTopics(buildReviewInput())).rejects.toBeInstanceOf(
      TopicReviewApiError,
    );
  });

  it('throws TopicReviewConfigError when web search is disabled', async () => {
    configService = buildConfigServiceMock({
      topicReview: {
        webSearchEnabled: false,
        lookbackHours: 48,
        suggestionTtlHours: 48,
        cronExpression: '0 6 * * *',
        cronEnabled: true,
      },
    });

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );

    await expect(reviewer.reviewTopics(buildReviewInput())).rejects.toBeInstanceOf(
      TopicReviewConfigError,
    );
  });

  it('uses zero cost and logs warning when model pricing is unknown', async () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();

    configService = buildConfigServiceMock({
      anthropic: {
        apiKey: 'test-anthropic-key',
        model: 'claude-future-9-0',
      },
    });
    client.messages.create.mockResolvedValueOnce(
      buildMessage(
        [
          buildTextBlock(
            JSON.stringify({
              suggestions: [
                {
                  title_uk: 'Тема',
                  summary_uk: 'Опис.',
                  sources: [{ url: 'https://example.com', title: 'Source' }],
                },
              ],
            }),
          ),
        ],
        100,
        100,
      ),
    );

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );
    const result = await reviewer.reviewTopics(buildReviewInput());

    expect(result.usage.estimatedCostUsd).toBe(0);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Anthropic pricing is not configured'),
    );
  });

  it('buildReviewPrompt renders all placeholders with optional values', () => {
    const prompt = buildReviewPrompt(buildReviewInput());

    expect(prompt.system).toContain('48 hours');
    expect(prompt.user).toContain('Category: Фізика (slug: physics)');
    expect(prompt.user).toContain(
      'Останні відкриття у фізиці високих енергій',
    );
    expect(prompt.user).toContain('Фокус на експериментах');
    expect(prompt.user).toContain('Return exactly 4 suggestions.');
    expect(prompt.user).toContain('- Нейтрино з глибокого космосу');
  });

  it('buildReviewPrompt uses fallback values when optional fields are missing', () => {
    const prompt = buildReviewPrompt({
      categorySlug: 'physics',
      categoryNameUk: 'Фізика',
      suggestionsCount: 4,
      recentTitlesUk: [],
      lookbackHours: 24,
    });

    expect(prompt.system).toContain('24 hours');
    expect(prompt.user).toContain('General news in this category.');
    expect(prompt.user).toContain('None.');
    expect(prompt.user).toContain('(no recent titles)');
  });

  it('maps APIError rejections to TopicReviewApiError with status metadata', async () => {
    client.messages.create.mockRejectedValueOnce(
      new APIError(
        429,
        { type: 'rate_limit_error' },
        'rate limited',
        undefined,
        'rate_limit_error',
      ),
    );

    const reviewer = new ClaudeTopicReviewer(
      configService as unknown as ConfigService<
        {
          anthropic: AnthropicConfig;
          topicReview: TopicReviewConfig;
        },
        true
      >,
      client,
    );

    await expect(reviewer.reviewTopics(buildReviewInput())).rejects.toMatchObject(
      {
        statusCode: 429,
        anthropicErrorType: 'rate_limit_error',
      },
    );
  });
});
