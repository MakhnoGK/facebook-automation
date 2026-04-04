import { Injectable, NotImplementedException } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';

@Injectable()
export class HackerNewsCollectorService implements INewsCollector {
  readonly sourceName = 'hackernews';

  async collect(): Promise<RawArticle[]> {
    throw new NotImplementedException(
      'HackerNewsCollectorService.collect is not implemented yet.',
    );
  }
}
