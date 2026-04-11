import { Injectable, NotImplementedException } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';

@Injectable()
export class DevtoCollectorService implements INewsCollector {
  readonly sourceName = 'devto';

  async collect(): Promise<RawArticle[]> {
    throw new NotImplementedException(
      'DevtoCollectorService.collect is not implemented yet.',
    );
  }
}
