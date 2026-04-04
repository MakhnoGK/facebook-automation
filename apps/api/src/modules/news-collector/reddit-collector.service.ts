import { Injectable, Logger } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';

@Injectable()
export class RedditCollectorService implements INewsCollector {
  private readonly logger = new Logger(RedditCollectorService.name);

  readonly sourceName = 'reddit';

  async collect(): Promise<RawArticle[]> {
    this.logger.warn('Reddit collector disabled — pending API approval');

    return [];
  }
}
