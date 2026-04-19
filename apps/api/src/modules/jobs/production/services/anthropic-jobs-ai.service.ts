import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APIError, Anthropic } from '@anthropic-ai/sdk';
import type { Message } from '@anthropic-ai/sdk/resources/messages/messages';
import type { AnthropicConfig } from '../../../../config/anthropic.config';
import { ANTHROPIC_PRICING } from '../../../topic-suggestions/providers/anthropic-pricing.constants';

interface AnthropicJsonResponse<T> {
  parsed: T;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  model: string;
}

interface ContentGenerationResponse {
  postText: string;
  imagePrompt: string;
}

export interface ContentGenerationInput {
  sourceTitle: string;
  rawContent: string;
  improvementHint?: string | null;
}

export interface ContentScoringResult {
  score: number;
  recommendation: string;
  dimensions: Record<string, number>;
  reasoning: string;
  improvement: string;
  suggestedForGroups: boolean;
}

@Injectable()
export class AnthropicJobsAiService {
  private readonly logger = new Logger(AnthropicJobsAiService.name);

  constructor(
    private readonly configService: ConfigService<
      { anthropic: AnthropicConfig },
      true
    >,
  ) {}

  async generateContent(
    input: ContentGenerationInput,
  ): Promise<AnthropicJsonResponse<ContentGenerationResponse>> {
    return this.runJsonPrompt<ContentGenerationResponse>({
      system:
        'You are a content writer for a Ukrainian tech/science Facebook page. Write engaging posts in Ukrainian language.',
      user: [
        'Rewrite this article as an engaging Facebook post in Ukrainian.',
        '',
        'Rules:',
        '- 150-300 words',
        '- Start with a hook (surprising fact or question)',
        '- Use simple language, avoid jargon',
        '- End with a question to encourage comments',
        '- Add 3-5 relevant hashtags at the end',
        '- Do NOT use markdown formatting',
        '',
        'Also generate an image prompt for the image generation model.',
        'The image prompt should be in English, detailed, and optimized for editorial illustration, flat design, tech/science theme.',
        input.improvementHint ? '' : null,
        input.improvementHint
          ? `Improve the result with this additional direction: ${input.improvementHint}`
          : null,
        '',
        'Respond ONLY with valid JSON, no other text:',
        '{',
        '  "postText": "...",',
        '  "imagePrompt": "..."',
        '}',
        '',
        `Article title: ${input.sourceTitle}`,
        `Article content: ${input.rawContent}`,
      ]
        .filter((line): line is string => line !== null)
        .join('\n'),
      validate: (value): value is ContentGenerationResponse =>
        typeof value === 'object' &&
        value !== null &&
        typeof (value as Record<string, unknown>)['postText'] === 'string' &&
        typeof (value as Record<string, unknown>)['imagePrompt'] === 'string',
    });
  }

  async scoreContent(
    postText: string,
  ): Promise<AnthropicJsonResponse<ContentScoringResult>> {
    return this.runJsonPrompt<ContentScoringResult>({
      system:
        'You are a content analyst for a Ukrainian tech/science Facebook page. Evaluate posts and return ONLY valid JSON, no other text.',
      user: [
        'Evaluate this Facebook post for a Ukrainian tech/science audience.',
        '',
        'Scoring criteria (each 1-10):',
        '- hook: Do first 1-2 lines stop scrolling? (surprising fact, provocative statement, number)',
        '- clarity: Understandable without extra context in 10 seconds?',
        '- engagement_potential: Encourages reaction or comment? (question, controversy, shareworthy)',
        '- topic_relevance: Is the topic relevant now? Trending or practical value?',
        '- share_worthiness: Would people share this to groups or friends?',
        '',
        'Weighted score formula:',
        'hook*0.25 + clarity*0.20 + engagement_potential*0.25 + topic_relevance*0.15 + share_worthiness*0.15',
        '',
        'Recommendation rules:',
        '>= 8.5 -> top (suggest for posting in groups)',
        '>= 6.0 -> standard (regular post)',
        '< 6.0 -> review (needs rework)',
        '',
        'Respond ONLY with valid JSON:',
        '{',
        '  "score": float,',
        '  "recommendation": "top"|"standard"|"review",',
        '  "dimensions": {',
        '    "hook": int,',
        '    "clarity": int,',
        '    "engagement_potential": int,',
        '    "topic_relevance": int,',
        '    "share_worthiness": int',
        '  },',
        '  "reasoning": "2-3 sentences explaining the score",',
        '  "improvement": "one specific actionable suggestion",',
        '  "suggested_for_groups": boolean',
        '}',
        '',
        'Post to evaluate:',
        postText,
      ].join('\n'),
      validate: isContentScoringResult,
    });
  }

  private async runJsonPrompt<T>(input: {
    system: string;
    user: string;
    validate(value: unknown): value is T;
  }): Promise<AnthropicJsonResponse<T>> {
    const config = this.configService.get('anthropic', { infer: true });

    if (config.apiKey.trim() === '') {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }

    const client = new Anthropic({ apiKey: config.apiKey });

    try {
      const response = await client.messages.create({
        model: config.model,
        max_tokens: 1024,
        system: input.system,
        messages: [
          {
            role: 'user',
            content: input.user,
          },
        ],
      });
      const rawText = extractTextResponse(response);
      const parsed = parseJsonPayload(rawText);

      if (!input.validate(parsed)) {
        throw new Error('Anthropic response failed schema validation');
      }

      return {
        parsed,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        costUsd: this.calculateCostUsd(
          config.model,
          response.usage.input_tokens,
          response.usage.output_tokens,
        ),
        model: config.model,
      };
    } catch (error) {
      if (error instanceof APIError) {
        throw new Error(
          `Anthropic request failed (${error.status ?? 'unknown'}): ${error.message}`,
        );
      }

      throw error;
    }
  }

  private calculateCostUsd(
    model: string,
    inputTokens: number,
    outputTokens: number,
  ): number {
    const pricing = ANTHROPIC_PRICING[model as keyof typeof ANTHROPIC_PRICING];

    if (pricing === undefined) {
      this.logger.warn(
        `Anthropic pricing is not configured for model "${model}". Falling back to 0.`,
      );
      return 0;
    }

    return Number(
      (
        (inputTokens / 1_000_000) * pricing.input +
        (outputTokens / 1_000_000) * pricing.output
      ).toFixed(6),
    );
  }
}

const extractTextResponse = (response: Message): string =>
  response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n')
    .trim();

const parseJsonPayload = (rawText: string): unknown => {
  const normalized = rawText
    .replace(/^```json\s*/iu, '')
    .replace(/^```\s*/iu, '')
    .replace(/```$/iu, '')
    .trim();

  return JSON.parse(normalized);
};

const isContentScoringResult = (value: unknown): value is ContentScoringResult => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  const dimensions = candidate['dimensions'];

  return (
    typeof candidate['score'] === 'number' &&
    typeof candidate['recommendation'] === 'string' &&
    typeof candidate['reasoning'] === 'string' &&
    typeof candidate['improvement'] === 'string' &&
    typeof candidate['suggested_for_groups'] === 'boolean' &&
    typeof dimensions === 'object' &&
    dimensions !== null &&
    !Array.isArray(dimensions)
  );
};
