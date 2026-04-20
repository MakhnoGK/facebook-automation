import { NotificationLevel } from '@facebook-automation/shared';

export type NotificationEventCategory =
  | 'job_lifecycle'
  | 'generation'
  | 'budget'
  | 'topic_review'
  | 'system';

export interface NotificationEventDefinition {
  eventKey: string;
  category: NotificationEventCategory;
  label: string;
  description: string;
  defaultEnabled: boolean;
  severity: NotificationLevel;
}

export const NOTIFICATION_EVENT_CATALOG: NotificationEventDefinition[] = [
  // Job lifecycle
  {
    eventKey: 'job.started',
    category: 'job_lifecycle',
    label: 'Job started',
    description: 'Triggered when a manual job run begins.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'job.completed',
    category: 'job_lifecycle',
    label: 'Job completed',
    description: 'Triggered when a job completes successfully.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'job.failed',
    category: 'job_lifecycle',
    label: 'Job failed',
    description: 'Triggered when a job fails with an error.',
    defaultEnabled: true,
    severity: NotificationLevel.ERROR,
  },
  {
    eventKey: 'job.timed_out',
    category: 'job_lifecycle',
    label: 'Job timed out',
    description: 'Triggered when a job exceeds its configured timeout.',
    defaultEnabled: true,
    severity: NotificationLevel.ERROR,
  },
  {
    eventKey: 'job.cancelled',
    category: 'job_lifecycle',
    label: 'Job cancelled',
    description: 'Triggered when an operator cancels a running job.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'job.resumed',
    category: 'job_lifecycle',
    label: 'Job resumed',
    description: 'Triggered when a job is resumed after failure.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  // Generation
  {
    eventKey: 'post.generated',
    category: 'generation',
    label: 'Post generated',
    description: 'New post draft produced by the content generator.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'post.scored',
    category: 'generation',
    label: 'Post scored',
    description: 'Content scorer evaluated a generated post.',
    defaultEnabled: false,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'post.image_generated',
    category: 'generation',
    label: 'Post image generated',
    description: 'Image generator attached an image to a post.',
    defaultEnabled: false,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'post.pending_review',
    category: 'generation',
    label: 'Post pending review',
    description: 'Post is ready for moderator review.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'post.approved',
    category: 'generation',
    label: 'Post approved',
    description: 'Moderator approved a post for publishing.',
    defaultEnabled: false,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'post.published',
    category: 'generation',
    label: 'Post published',
    description: 'Post successfully published to Facebook.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'post.fb_rejected',
    category: 'generation',
    label: 'Facebook rejected post',
    description: 'Facebook rejected the post with a business rule violation.',
    defaultEnabled: true,
    severity: NotificationLevel.WARNING,
  },
  {
    eventKey: 'post.fb_failed',
    category: 'generation',
    label: 'Facebook publish failed',
    description: 'Publishing to Facebook failed after retries.',
    defaultEnabled: true,
    severity: NotificationLevel.ERROR,
  },
  // Budget
  {
    eventKey: 'budget.threshold_50',
    category: 'budget',
    label: 'Budget 50% reached',
    description: 'Daily AI budget is half-consumed.',
    defaultEnabled: false,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'budget.threshold_80',
    category: 'budget',
    label: 'Budget 80% reached',
    description: 'Daily AI budget is nearing the limit.',
    defaultEnabled: true,
    severity: NotificationLevel.WARNING,
  },
  {
    eventKey: 'budget.threshold_95',
    category: 'budget',
    label: 'Budget 95% reached',
    description: 'Daily AI budget is close to exhaustion.',
    defaultEnabled: true,
    severity: NotificationLevel.WARNING,
  },
  {
    eventKey: 'budget.threshold_100',
    category: 'budget',
    label: 'Budget exhausted',
    description: 'Daily AI budget has been fully consumed.',
    defaultEnabled: true,
    severity: NotificationLevel.ERROR,
  },
  {
    eventKey: 'budget.daily_summary',
    category: 'budget',
    label: 'Daily budget summary',
    description: 'Daily rollup of AI spend across providers.',
    defaultEnabled: false,
    severity: NotificationLevel.INFO,
  },
  // Topic review
  {
    eventKey: 'topics.review_completed',
    category: 'topic_review',
    label: 'Topic review completed',
    description: 'Daily topic reviewer finished successfully.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'topics.review_partial_failure',
    category: 'topic_review',
    label: 'Topic review partial failure',
    description: 'Some categories failed during topic review.',
    defaultEnabled: true,
    severity: NotificationLevel.WARNING,
  },
  {
    eventKey: 'topics.review_failed',
    category: 'topic_review',
    label: 'Topic review failed',
    description: 'Topic review run failed completely.',
    defaultEnabled: true,
    severity: NotificationLevel.ERROR,
  },
  // System
  {
    eventKey: 'system.job_frozen_by_admin',
    category: 'system',
    label: 'Job frozen by admin',
    description: 'An operator froze scheduling for a job.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'system.job_unfrozen_by_admin',
    category: 'system',
    label: 'Job unfrozen by admin',
    description: 'An operator restored scheduling for a job.',
    defaultEnabled: true,
    severity: NotificationLevel.INFO,
  },
  {
    eventKey: 'system.redis_disconnected',
    category: 'system',
    label: 'Redis disconnected',
    description: 'Redis connection was lost — job runtime is impacted.',
    defaultEnabled: true,
    severity: NotificationLevel.ERROR,
  },
  {
    eventKey: 'system.db_disconnected',
    category: 'system',
    label: 'Database disconnected',
    description: 'Postgres connection was lost.',
    defaultEnabled: true,
    severity: NotificationLevel.ERROR,
  },
];

export const NOTIFICATION_EVENT_BY_KEY = new Map(
  NOTIFICATION_EVENT_CATALOG.map((event) => [event.eventKey, event]),
);

export const NOTIFICATION_EVENT_CATEGORIES: {
  key: NotificationEventCategory;
  label: string;
}[] = [
  { key: 'job_lifecycle', label: 'Job lifecycle' },
  { key: 'generation', label: 'Generation' },
  { key: 'budget', label: 'Budget' },
  { key: 'topic_review', label: 'Topic review' },
  { key: 'system', label: 'System' },
];
