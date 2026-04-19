import { AiBudgetRecordEntity } from '../modules/budget/entities/ai-budget-record.entity';
import { PostAnalyticsEntity } from '../modules/analytics/entities/post-analytics.entity';
import { ApiUsageEntity } from '../modules/api-usage/entities/api-usage.entity';
import { CommentEntity } from '../modules/comments/entities/comment.entity';
import { FacebookCredentialsEntity } from '../modules/credentials/entities/facebook-credentials.entity';
import { JobConfigEntity } from '../modules/jobs/entities/job-config.entity';
import { JobRunEntity } from '../modules/jobs/entities/job-run.entity';
import { JobStepEntity } from '../modules/jobs/entities/job-step.entity';
import { NotificationLogEntity } from '../modules/notifications/entities/notification-log.entity';
import { NotificationPreferenceEntity } from '../modules/notifications/entities/notification-preference.entity';
import { PostContentVersionEntity } from '../modules/posts/entities/post-content-version.entity';
import { PostImageEntity } from '../modules/posts/entities/post-image.entity';
import { PostEntity } from '../modules/posts/entities/post.entity';
import { TopicCategory } from '../modules/topic-categories/entities/topic-category.entity';
import { TopicSuggestion } from '../modules/topic-suggestions/entities/topic-suggestion.entity';
import { WorkflowOperationEntity } from '../modules/workflows/entities/workflow-operation.entity';
import { WorkflowRunEntity } from '../modules/workflows/entities/workflow-run.entity';

export const API_ENTITIES = [
  PostEntity,
  PostContentVersionEntity,
  PostImageEntity,
  CommentEntity,
  ApiUsageEntity,
  TopicCategory,
  TopicSuggestion,
  WorkflowRunEntity,
  WorkflowOperationEntity,
  PostAnalyticsEntity,
  FacebookCredentialsEntity,
  JobConfigEntity,
  JobRunEntity,
  JobStepEntity,
  AiBudgetRecordEntity,
  NotificationPreferenceEntity,
  NotificationLogEntity,
] as const;
