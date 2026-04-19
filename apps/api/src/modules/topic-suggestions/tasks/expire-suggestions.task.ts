import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import type { TopicReviewConfig } from '../../../config/topic-review.config';
import { TopicSuggestionsService } from '../topic-suggestions.service';

@Injectable()
export class ExpireSuggestionsTask {
  private readonly logger = new Logger(ExpireSuggestionsTask.name);

  constructor(
    private readonly configService: ConfigService<
      {
        topicReview: TopicReviewConfig;
      },
      true
    >,
    private readonly topicSuggestionsService: TopicSuggestionsService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async handle(): Promise<void> {
    const topicReviewConfig = this.configService.get('topicReview', {
      infer: true,
    });

    if (!topicReviewConfig.cronEnabled) {
      return;
    }

    try {
      const { expiredCount } =
        await this.topicSuggestionsService.expireStaleSuggestions();

      if (expiredCount > 0) {
        this.logger.log(`Expired ${expiredCount} stale topic suggestions`);
      } else {
        this.logger.debug('No stale topic suggestions to expire');
      }
    } catch (error) {
      this.logger.error(
        'Failed to expire stale topic suggestions',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
