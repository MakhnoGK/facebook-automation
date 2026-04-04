/**
 * Lifecycle status of a Facebook post in the moderation pipeline.
 */
export enum PostStatus {
  /** Post has been collected from a news source and is awaiting AI processing. */
  PENDING = 'pending',
  /** Post is ready for content generation. */
  DRAFT = 'draft',
  /** AI is currently rewriting/scoring the post. */
  PROCESSING = 'processing',
  /** AI-generated content is available for downstream moderation/scoring. */
  GENERATED = 'generated',
  /** AI-generated image is attached and the post is ready for the next scoring stage. */
  SCORED = 'scored',
  /** AI scoring is complete and the post is awaiting human moderation. */
  PENDING_REVIEW = 'pending_review',
  /** Post has been processed and is awaiting human review. */
  REVIEW = 'review',
  /** Post has been approved by a human moderator and is scheduled for publishing. */
  APPROVED = 'approved',
  /** Post has been rejected by a human moderator. */
  REJECTED = 'rejected',
  /** Post has been successfully published to Facebook. */
  PUBLISHED = 'published',
  /** Post publishing failed after all retries. */
  FAILED = 'failed',
}

/**
 * Lifecycle status of a Facebook comment and its AI-drafted reply.
 */
export enum CommentStatus {
  /** Comment has been collected and a reply is pending AI drafting. */
  PENDING = 'pending',
  /** An AI reply has been drafted and is awaiting human approval. */
  DRAFT = 'draft',
  /** The AI-drafted reply has been approved by a human. */
  APPROVED = 'approved',
  /** The reply has been published to Facebook. */
  REPLIED = 'replied',
  /** The comment was dismissed — no reply needed. */
  DISMISSED = 'dismissed',
}

/**
 * Semantic category of a Facebook comment, used to prioritise reply drafting.
 */
export enum CommentCategory {
  /** General question about the post content. */
  QUESTION = 'question',
  /** Positive feedback or praise. */
  POSITIVE = 'positive',
  /** Negative feedback or criticism. */
  NEGATIVE = 'negative',
  /** Spam, off-topic, or low-value content. */
  SPAM = 'spam',
  /** Does not fit any other category. */
  OTHER = 'other',
}

/**
 * Overall result status of a single automation workflow execution.
 */
export enum WorkflowRunStatus {
  /** Workflow is currently executing. */
  RUNNING = 'running',
  /** Workflow finished without errors. */
  COMPLETED = 'completed',
  /** Workflow paused because a configured budget threshold was reached. */
  BUDGET_PAUSED = 'budget_paused',
  /** Workflow paused because an external/system error requires intervention. */
  ERROR_PAUSED = 'error_paused',
  /** Workflow finished with one or more errors. */
  FAILED = 'failed',
  /** Workflow was cancelled before completion. */
  CANCELLED = 'cancelled',
}

/**
 * Fine-grained status of a single operation within a workflow run.
 */
export enum WorkflowOperationStatus {
  /** Operation is currently running. */
  RUNNING = 'running',
  /** Operation completed successfully. */
  COMPLETED = 'completed',
  /** Operation failed with an error. */
  FAILED = 'failed',
  /** Operation was cancelled before completion. */
  CANCELLED = 'cancelled',
}

/**
 * Severity level for system notifications (Telegram alerts, in-app banners).
 */
export enum NotificationLevel {
  /** Informational message — no action required. */
  INFO = 'info',
  /** Something noteworthy that may need attention. */
  WARNING = 'warning',
  /** A critical error requiring immediate attention. */
  ERROR = 'error',
}
