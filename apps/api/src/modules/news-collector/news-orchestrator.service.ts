import { Inject, Injectable } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';
import {
  ARXIV_NEWS_COLLECTOR_TOKEN,
  HACKER_NEWS_COLLECTOR_TOKEN,
  REDDIT_NEWS_COLLECTOR_TOKEN,
} from '@facebook-automation/shared';

@Injectable()
export class NewsOrchestratorService {
  constructor(
    @Inject(ARXIV_NEWS_COLLECTOR_TOKEN)
    private readonly arxivCollector: INewsCollector,
    @Inject(HACKER_NEWS_COLLECTOR_TOKEN)
    private readonly hackerNewsCollector: INewsCollector,
    @Inject(REDDIT_NEWS_COLLECTOR_TOKEN)
    private readonly redditCollector: INewsCollector,
  ) {}

  async collect(): Promise<RawArticle[]> {
    const results = await Promise.all([
      this.arxivCollector.collect(),
      this.hackerNewsCollector.collect(),
      this.redditCollector.collect(),
    ]);

    return results.flat();
  }
}
