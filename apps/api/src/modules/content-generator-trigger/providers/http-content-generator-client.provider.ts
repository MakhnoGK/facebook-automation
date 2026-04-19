import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ContentGeneratorConfig } from '../../../config/content-generator.config';
import { ContentGeneratorTriggerError } from '../errors/content-generator-trigger.error';
import type {
  IContentGeneratorClient,
  TriggerFromSuggestionPayload,
} from '../interfaces/content-generator-client.interface';

const REQUEST_TIMEOUT_MS = 10_000;
const RESPONSE_BODY_SNIPPET_LIMIT = 500;

@Injectable()
export class HttpContentGeneratorClient implements IContentGeneratorClient {
  private readonly logger = new Logger(HttpContentGeneratorClient.name);

  constructor(
    private readonly configService: ConfigService<
      { contentGenerator: ContentGeneratorConfig },
      true
    >,
  ) {}

  async triggerFromSuggestion(
    payload: TriggerFromSuggestionPayload,
  ): Promise<void> {
    const config = this.configService.get('contentGenerator', { infer: true });

    if (config.webhookUrl.trim() === '') {
      throw new ContentGeneratorTriggerError(
        'CONTENT_GENERATOR_WEBHOOK_URL is not configured',
      );
    }

    let response: Response;

    try {
      response = await fetch(config.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [config.authHeaderName]: config.internalApiKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      throw new ContentGeneratorTriggerError(
        `Failed to reach content-generator webhook at ${config.webhookUrl}: ${
          error instanceof Error ? error.message : String(error)
        }`,
        { cause: error },
      );
    }

    if (!response.ok) {
      const bodyText = await response.text().catch(() => '');
      const snippet = bodyText.slice(0, RESPONSE_BODY_SNIPPET_LIMIT);

      throw new ContentGeneratorTriggerError(
        `Content-generator webhook returned HTTP ${response.status}: ${snippet}`,
        {
          statusCode: response.status,
          responseBody: snippet,
        },
      );
    }

    this.logger.log(
      `Triggered content-generator for suggestion ${payload.suggestionId}`,
    );
  }
}
