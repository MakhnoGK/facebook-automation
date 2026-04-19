import { TopicReviewError } from './topic-review.error';

export class TopicReviewApiError extends TopicReviewError {
  constructor(
    message: string,
    public readonly cause: unknown,
    public readonly statusCode?: number,
    public readonly anthropicErrorType?: string | null,
  ) {
    super(message);
  }
}
