import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { InternalApiKeyGuard } from '../../common/guards/internal-api-key.guard';
import { BudgetModule } from '../budget/budget.module';
import { ContentGeneratorTriggerModule } from '../content-generator-trigger/content-generator-trigger.module';
import { JobsModule } from '../jobs/jobs.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PostEntity } from '../posts/entities/post.entity';
import { TopicCategoriesModule } from '../topic-categories/topic-categories.module';
import { TopicCategory } from '../topic-categories/entities/topic-category.entity';
import { WorkflowRunEntity } from '../workflows/entities/workflow-run.entity';
import { TopicSuggestion } from './entities/topic-suggestion.entity';
import { TOPIC_REVIEWER_TOKEN } from './interfaces/topic-reviewer.tokens';
import { ClaudeTopicReviewer } from './providers/claude-topic-reviewer.provider';
import {
  InternalTopicSuggestionsController,
  TopicSuggestionsController,
} from './topic-suggestions.controller';
import { TopicSuggestionsRepository } from './topic-suggestions.repository';
import { TopicSuggestionsService } from './topic-suggestions.service';
import { ExpireSuggestionsTask } from './tasks/expire-suggestions.task';

@Module({
  imports: [
    TopicCategoriesModule,
    BudgetModule,
    forwardRef(() => JobsModule),
    ContentGeneratorTriggerModule,
    NotificationsModule,
    TypeOrmModule.forFeature([
      TopicSuggestion,
      TopicCategory,
      PostEntity,
      WorkflowRunEntity,
    ]),
  ],
  controllers: [InternalTopicSuggestionsController, TopicSuggestionsController],
  providers: [
    TopicSuggestionsRepository,
    TopicSuggestionsService,
    ExpireSuggestionsTask,
    ClaudeTopicReviewer,
    ApiKeyGuard,
    InternalApiKeyGuard,
    {
      provide: TOPIC_REVIEWER_TOKEN,
      useClass: ClaudeTopicReviewer,
    },
  ],
  exports: [TopicSuggestionsRepository, TopicSuggestionsService, TOPIC_REVIEWER_TOKEN],
})
export class TopicSuggestionsModule {}
