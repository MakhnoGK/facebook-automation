import { Injectable, NotImplementedException } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';

@Injectable()
export class ArxivCollectorService implements INewsCollector {
  readonly sourceName = 'arxiv';

  async collect(): Promise<RawArticle[]> {
    throw new NotImplementedException(
      'ArxivCollectorService.collect is not implemented yet.',
    );
  }
}
