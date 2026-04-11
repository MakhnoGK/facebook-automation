import { Injectable, NotImplementedException } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';

@Injectable()
export class NasaApodCollectorService implements INewsCollector {
  readonly sourceName = 'nasa_apod';

  async collect(): Promise<RawArticle[]> {
    throw new NotImplementedException(
      'NasaApodCollectorService.collect is not implemented yet.',
    );
  }
}
