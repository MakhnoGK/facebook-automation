import { Module } from '@nestjs/common';
import {
  ARXIV_NEWS_COLLECTOR_TOKEN,
  DEVTO_NEWS_COLLECTOR_TOKEN,
  NASA_APOD_COLLECTOR_TOKEN,
  REDDIT_NEWS_COLLECTOR_TOKEN,
} from '@facebook-automation/shared';
import { ArxivCollectorService } from './arxiv-collector.service';
import { DevtoCollectorService } from './devto-collector.service';
import { NasaApodCollectorService } from './nasa-apod-collector.service';
import { NewsOrchestratorService } from './news-orchestrator.service';
import { RedditCollectorService } from './reddit-collector.service';

@Module({
  providers: [
    ArxivCollectorService,
    DevtoCollectorService,
    NasaApodCollectorService,
    RedditCollectorService,
    NewsOrchestratorService,
    {
      provide: ARXIV_NEWS_COLLECTOR_TOKEN,
      useExisting: ArxivCollectorService,
    },
    {
      provide: DEVTO_NEWS_COLLECTOR_TOKEN,
      useExisting: DevtoCollectorService,
    },
    {
      provide: NASA_APOD_COLLECTOR_TOKEN,
      useExisting: NasaApodCollectorService,
    },
    {
      provide: REDDIT_NEWS_COLLECTOR_TOKEN,
      useExisting: RedditCollectorService,
    },
  ],
  exports: [
    NewsOrchestratorService,
    ARXIV_NEWS_COLLECTOR_TOKEN,
    DEVTO_NEWS_COLLECTOR_TOKEN,
    NASA_APOD_COLLECTOR_TOKEN,
    REDDIT_NEWS_COLLECTOR_TOKEN,
  ],
})
export class NewsCollectorModule {}
