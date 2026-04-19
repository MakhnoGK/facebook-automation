import { TopicReviewError } from './topic-review.error';

export class TopicReviewParseError extends TopicReviewError {
  constructor(
    message: string,
    public readonly rawText: string,
  ) {
    super(message);
  }
}
