import { Module } from '@nestjs/common';
import {
  ARXIV_NEWS_COLLECTOR_TOKEN,
  HACKER_NEWS_COLLECTOR_TOKEN,
  REDDIT_NEWS_COLLECTOR_TOKEN,
} from '@facebook-automation/shared';
import { ArxivCollectorService } from './arxiv-collector.service';
import { HackerNewsCollectorService } from './hacker-news-collector.service';
import { NewsOrchestratorService } from './news-orchestrator.service';
import { RedditCollectorService } from './reddit-collector.service';

@Module({
  providers: [
    ArxivCollectorService,
    HackerNewsCollectorService,
    RedditCollectorService,
    NewsOrchestratorService,
    {
      provide: ARXIV_NEWS_COLLECTOR_TOKEN,
      useExisting: ArxivCollectorService,
    },
    {
      provide: HACKER_NEWS_COLLECTOR_TOKEN,
      useExisting: HackerNewsCollectorService,
    },
    {
      provide: REDDIT_NEWS_COLLECTOR_TOKEN,
      useExisting: RedditCollectorService,
    },
  ],
  exports: [
    NewsOrchestratorService,
    ARXIV_NEWS_COLLECTOR_TOKEN,
    HACKER_NEWS_COLLECTOR_TOKEN,
    REDDIT_NEWS_COLLECTOR_TOKEN,
  ],
})
export class NewsCollectorModule {}
