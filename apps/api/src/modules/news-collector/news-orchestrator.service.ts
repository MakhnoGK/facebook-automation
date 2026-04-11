import { Inject, Injectable } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';
import {
  ARXIV_NEWS_COLLECTOR_TOKEN,
  DEVTO_NEWS_COLLECTOR_TOKEN,
  NASA_APOD_COLLECTOR_TOKEN,
  REDDIT_NEWS_COLLECTOR_TOKEN,
} from '@facebook-automation/shared';

@Injectable()
export class NewsOrchestratorService {
  constructor(
    @Inject(ARXIV_NEWS_COLLECTOR_TOKEN)
    private readonly arxivCollector: INewsCollector,
    @Inject(DEVTO_NEWS_COLLECTOR_TOKEN)
    private readonly devtoCollector: INewsCollector,
    @Inject(NASA_APOD_COLLECTOR_TOKEN)
    private readonly nasaApodCollector: INewsCollector,
    @Inject(REDDIT_NEWS_COLLECTOR_TOKEN)
    private readonly redditCollector: INewsCollector,
  ) {}

  async collect(): Promise<RawArticle[]> {
    const results = await Promise.all([
      this.arxivCollector.collect(),
      this.devtoCollector.collect(),
      this.nasaApodCollector.collect(),
      this.redditCollector.collect(),
    ]);

    return results.flat();
  }
}
