import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APIError, Anthropic } from '@anthropic-ai/sdk';
import type { Message } from '@anthropic-ai/sdk/resources/messages/messages';
import type { AnthropicConfig } from '../../../config/anthropic.config';
import type { TopicReviewConfig } from '../../../config/topic-review.config';
import {
  TopicReviewApiError,
  TopicReviewConfigError,
  TopicReviewParseError,
} from '../errors';
import type {
  ITopicReviewer,
  ReviewedSuggestion,
  ReviewTopicsInput,
  ReviewTopicsResult,
} from '../interfaces/topic-reviewer.interface';
import { ANTHROPIC_PRICING, WEB_SEARCH_COST_USD } from './anthropic-pricing.constants';

interface ReviewMessageRequest {
  model: string;
  max_tokens: number;
  tools: [
    {
      type: 'web_search_20250305';
      name: 'web_search';
    },
  ];
  system: string;
  messages: [
    {
      role: 'user';
      content: string;
    },
  ];
}

interface AnthropicClient {
  messages: {
    create(params: ReviewMessageRequest): Promise<Message>;
  };
}

interface ParsedSuggestionSource {
  url: string;
  title: string;
  published_at?: string;
}

interface ParsedSuggestion {
  title_uk: string;
  summary_uk: string;
  sources: ParsedSuggestionSource[];
  reasoning?: string;
}

interface ParsedSuggestionsPayload {
  suggestions: ParsedSuggestion[];
}

export const REVIEW_SYSTEM_PROMPT_TEMPLATE = `You are a science and technology news curator for a Ukrainian Facebook page 
"Науковий Фронт" (Scientific Front). Your job is to find the most interesting, 
significant, and discussion-worthy recent developments in a given category.

You have access to a web_search tool. Use it to find news from the last 
{{LOOKBACK_HOURS}} hours. Issue multiple targeted searches if needed.

Quality criteria:
- Prioritize primary sources: university press releases, peer-reviewed papers, 
  official announcements, reputable science outlets (Nature, Science, 
  Ars Technica, IEEE Spectrum, Quanta Magazine, MIT Technology Review, etc.)
- Favor novelty and scientific significance over clickbait or hype
- Avoid speculative rumors without primary sources
- Avoid purely commercial product announcements unless scientifically significant

Output: return STRICTLY a JSON object matching this TypeScript type, and 
nothing else (no markdown code fences, no commentary):

{
  "suggestions": Array<{
    "title_uk": string,      // Ukrainian, engaging but not clickbait, max 120 chars
    "summary_uk": string,    // Ukrainian, 2-4 sentences, neutral encyclopedic tone
    "sources": Array<{
      "url": string,
      "title": string,
      "published_at"?: string  // ISO 8601 if known
    }>,
    "reasoning": string       // English, 1 sentence, why this matters
  }>
}`;

export const REVIEW_USER_PROMPT_TEMPLATE = `Category: {{CATEGORY_NAME_UK}} (slug: {{CATEGORY_SLUG}})

Category focus:
{{CATEGORY_DESCRIPTION}}

Additional guidance:
{{PROMPT_HINTS}}

Return exactly {{SUGGESTIONS_COUNT}} suggestions.

DO NOT suggest topics already covered recently. Here are titles published or 
suggested in the last 14 days — avoid these AND topics that are semantically 
very close to them:

{{RECENT_TITLES_BULLET_LIST}}

Begin your research now using web_search, then return the JSON.`;

export const buildReviewPrompt = (
  input: ReviewTopicsInput,
): { system: string; user: string } => {
  const recentTitlesBulletList =
    input.recentTitlesUk.length > 0
      ? input.recentTitlesUk.map((title) => `- ${title}`).join('\n')
      : '(no recent titles)';

  return {
    system: REVIEW_SYSTEM_PROMPT_TEMPLATE.replace(
      '{{LOOKBACK_HOURS}}',
      String(input.lookbackHours),
    ),
    user: REVIEW_USER_PROMPT_TEMPLATE
      .replace('{{CATEGORY_NAME_UK}}', input.categoryNameUk)
      .replace('{{CATEGORY_SLUG}}', input.categorySlug)
      .replace(
        '{{CATEGORY_DESCRIPTION}}',
        normalizePromptValue(
          input.categoryDescription,
          'General news in this category.',
        ),
      )
      .replace(
        '{{PROMPT_HINTS}}',
        normalizePromptValue(input.promptHints, 'None.'),
      )
      .replace('{{SUGGESTIONS_COUNT}}', String(input.suggestionsCount))
      .replace('{{RECENT_TITLES_BULLET_LIST}}', recentTitlesBulletList),
  };
};

@Injectable()
export class ClaudeTopicReviewer implements ITopicReviewer {
  private readonly logger = new Logger(ClaudeTopicReviewer.name);
  private readonly anthropicConfig: AnthropicConfig;
  private readonly topicReviewConfig: TopicReviewConfig;
  private readonly client: AnthropicClient | null;

  constructor(
    private readonly configService: ConfigService<
      {
        anthropic: AnthropicConfig;
        topicReview: TopicReviewConfig;
      },
      true
    >,
    @Optional()
    client?: AnthropicClient,
  ) {
    this.anthropicConfig = this.configService.get('anthropic', { infer: true });
    this.topicReviewConfig = this.configService.get('topicReview', {
      infer: true,
    });
    this.client =
      client ??
      (this.anthropicConfig.apiKey !== ''
        ? new Anthropic({ apiKey: this.anthropicConfig.apiKey })
        : null);
  }

  async reviewTopics(input: ReviewTopicsInput): Promise<ReviewTopicsResult> {
    if (!this.topicReviewConfig.webSearchEnabled) {
      throw new TopicReviewConfigError(
        'Topic review requires Anthropic web search to be enabled.',
      );
    }

    if (this.anthropicConfig.apiKey === '' || this.client === null) {
      throw new TopicReviewConfigError('ANTHROPIC_API_KEY is not configured.');
    }

    const prompt = buildReviewPrompt(input);

    try {
      const response = await this.client.messages.create({
        model: this.anthropicConfig.model,
        max_tokens: 4096,
        tools: [
          {
            type: 'web_search_20250305',
            name: 'web_search',
          },
        ],
        system: prompt.system,
        messages: [
          {
            role: 'user',
            content: prompt.user,
          },
        ],
      });

      const webSearchCount = response.content.filter(
        (block) => block.type === 'server_tool_use' && block.name === 'web_search',
      ).length;
      const rawText = response.content
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('\n')
        .trim();
      const parsedPayload = parseSuggestionsPayload(rawText);

      return {
        suggestions: parsedPayload.suggestions.map(mapParsedSuggestion),
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          webSearchCount,
          estimatedCostUsd: this.calculateEstimatedCostUsd(
            this.anthropicConfig.model,
            response.usage.input_tokens,
            response.usage.output_tokens,
            webSearchCount,
          ),
        },
      };
    } catch (error) {
      if (error instanceof TopicReviewParseError) {
        throw error;
      }

      if (error instanceof APIError) {
        const statusCode =
          typeof error.status === 'number' ? error.status : undefined;
        const anthropicErrorType =
          typeof error.type === 'string' || error.type === null
            ? error.type
            : undefined;

        throw new TopicReviewApiError(
          'Anthropic topic review request failed.',
          error,
          statusCode,
          anthropicErrorType,
        );
      }

      throw new TopicReviewApiError(
        'Anthropic topic review request failed.',
        error,
      );
    }
  }

  private calculateEstimatedCostUsd(
    model: string,
    inputTokens: number,
    outputTokens: number,
    webSearchCount: number,
  ): number {
    const pricing = ANTHROPIC_PRICING[model as keyof typeof ANTHROPIC_PRICING];

    if (!pricing) {
      this.logger.warn(
        `Anthropic pricing is not configured for model "${model}". Estimated cost set to 0.`,
      );
      return 0;
    }

    const estimatedCostUsd =
      (inputTokens / 1_000_000) * pricing.input +
      (outputTokens / 1_000_000) * pricing.output +
      webSearchCount * WEB_SEARCH_COST_USD;

    return Number(estimatedCostUsd.toFixed(6));
  }
}

const normalizePromptValue = (
  value: string | undefined,
  fallback: string,
): string => {
  if (value === undefined) {
    return fallback;
  }

  const normalizedValue = value.trim();

  return normalizedValue === '' ? fallback : normalizedValue;
};

const mapParsedSuggestion = (
  suggestion: ParsedSuggestion,
): ReviewedSuggestion => {
  const sources = suggestion.sources.map((source) => ({
    url: source.url,
    title: source.title,
    ...(source.published_at !== undefined
      ? { publishedAt: source.published_at }
      : {}),
  }));

  return {
    titleUk: suggestion.title_uk,
    summaryUk: suggestion.summary_uk,
    sources,
    ...(suggestion.reasoning !== undefined
      ? { reasoning: suggestion.reasoning }
      : {}),
  };
};

const parseSuggestionsPayload = (rawText: string): ParsedSuggestionsPayload => {
  const directParse = tryParseJson(rawText);

  if (directParse) {
    return validateSuggestionsPayload(directParse, rawText);
  }

  const fencedParse = tryParseJson(stripCodeFences(rawText));

  if (fencedParse) {
    return validateSuggestionsPayload(fencedParse, rawText);
  }

  const jsonCandidate = extractFirstJsonObject(rawText);

  if (jsonCandidate) {
    const extractedParse = tryParseJson(jsonCandidate);

    if (extractedParse) {
      return validateSuggestionsPayload(extractedParse, rawText);
    }
  }

  throw new TopicReviewParseError(
    'Anthropic topic review response did not contain valid JSON.',
    rawText,
  );
};

const tryParseJson = (value: string): unknown => {
  const trimmedValue = value.trim();

  if (trimmedValue === '') {
    return null;
  }

  try {
    return JSON.parse(trimmedValue);
  } catch {
    return null;
  }
};

const stripCodeFences = (value: string): string => {
  const trimmedValue = value.trim();

  return trimmedValue
    .replace(/^```json\s*/u, '')
    .replace(/^```\s*/u, '')
    .replace(/\s*```$/u, '');
};

const extractFirstJsonObject = (value: string): string | null => {
  const startIndex = value.indexOf('{');

  if (startIndex === -1) {
    return null;
  }

  let depth = 0;
  let inString = false;
  let isEscaped = false;

  for (let index = startIndex; index < value.length; index += 1) {
    const character = value[index];

    if (character === undefined) {
      break;
    }

    if (inString) {
      if (isEscaped) {
        isEscaped = false;
        continue;
      }

      if (character === '\\') {
        isEscaped = true;
        continue;
      }

      if (character === '"') {
        inString = false;
      }

      continue;
    }

    if (character === '"') {
      inString = true;
      continue;
    }

    if (character === '{') {
      depth += 1;
    }

    if (character === '}') {
      depth -= 1;

      if (depth === 0) {
        return value.slice(startIndex, index + 1);
      }
    }
  }

  return null;
};

const validateSuggestionsPayload = (
  value: unknown,
  rawText: string,
): ParsedSuggestionsPayload => {
  if (!isRecord(value) || !Array.isArray(value['suggestions'])) {
    throw new TopicReviewParseError(
      'Anthropic topic review response is missing a suggestions array.',
      rawText,
    );
  }

  const suggestions = value['suggestions'].map((suggestion, index) =>
    validateSuggestion(suggestion, index, rawText),
  );

  return { suggestions };
};

const validateSuggestion = (
  value: unknown,
  index: number,
  rawText: string,
): ParsedSuggestion => {
  if (!isRecord(value)) {
    throw new TopicReviewParseError(
      `Suggestion at index ${index} is not an object.`,
      rawText,
    );
  }

  const titleUk = value['title_uk'];
  const summaryUk = value['summary_uk'];
  const sources = value['sources'];
  const reasoning = value['reasoning'];

  if (
    typeof titleUk !== 'string' ||
    titleUk.trim() === '' ||
    titleUk.length > 300
  ) {
    throw new TopicReviewParseError(
      `Suggestion at index ${index} has invalid title_uk.`,
      rawText,
    );
  }

  if (typeof summaryUk !== 'string' || summaryUk.trim() === '') {
    throw new TopicReviewParseError(
      `Suggestion at index ${index} has invalid summary_uk.`,
      rawText,
    );
  }

  if (!Array.isArray(sources)) {
    throw new TopicReviewParseError(
      `Suggestion at index ${index} has invalid sources.`,
      rawText,
    );
  }

  const normalizedReasoning =
    typeof reasoning === 'string' && reasoning.trim() !== ''
      ? reasoning.trim()
      : undefined;

  return {
    title_uk: titleUk.trim(),
    summary_uk: summaryUk.trim(),
    sources: sources.map((source, sourceIndex) =>
      validateSuggestionSource(source, index, sourceIndex, rawText),
    ),
    ...(normalizedReasoning !== undefined
      ? { reasoning: normalizedReasoning }
      : {}),
  };
};

const validateSuggestionSource = (
  value: unknown,
  suggestionIndex: number,
  sourceIndex: number,
  rawText: string,
): ParsedSuggestionSource => {
  if (!isRecord(value)) {
    throw new TopicReviewParseError(
      `Source at suggestion ${suggestionIndex}, index ${sourceIndex} is not an object.`,
      rawText,
    );
  }

  const url = value['url'];
  const title = value['title'];
  const publishedAt = value['published_at'];

  if (typeof url !== 'string' || url.trim() === '') {
    throw new TopicReviewParseError(
      `Source at suggestion ${suggestionIndex}, index ${sourceIndex} has invalid url.`,
      rawText,
    );
  }

  if (typeof title !== 'string' || title.trim() === '') {
    throw new TopicReviewParseError(
      `Source at suggestion ${suggestionIndex}, index ${sourceIndex} has invalid title.`,
      rawText,
    );
  }

  if (publishedAt !== undefined && typeof publishedAt !== 'string') {
    throw new TopicReviewParseError(
      `Source at suggestion ${suggestionIndex}, index ${sourceIndex} has invalid published_at.`,
      rawText,
    );
  }

  return {
    url: url.trim(),
    title: title.trim(),
    ...(publishedAt !== undefined ? { published_at: publishedAt } : {}),
  };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
