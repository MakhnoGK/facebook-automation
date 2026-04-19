import { Injectable, Logger } from '@nestjs/common';
import type {
  IContentGeneratorClient,
  TriggerFromSuggestionPayload,
} from '../interfaces/content-generator-client.interface';

@Injectable()
export class MockContentGeneratorClient implements IContentGeneratorClient {
  private readonly logger = new Logger(MockContentGeneratorClient.name);

  async triggerFromSuggestion(
    payload: TriggerFromSuggestionPayload,
  ): Promise<void> {
    this.logger.log(
      `[MOCK] triggerFromSuggestion called | suggestionId=${payload.suggestionId} | categorySlug=${payload.categorySlug} | sources=${payload.sources.length}`,
    );
    this.logger.debug(`[MOCK] payload: ${JSON.stringify(payload)}`);
    await Promise.resolve();
  }
}
