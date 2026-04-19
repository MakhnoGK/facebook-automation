import type { StepCursor } from '../contracts/step-cursor';

export const selectFreshestCursor = (
  postgresCursor: StepCursor | null,
  redisCursor: StepCursor | null,
): StepCursor | null => {
  if (postgresCursor === null) {
    return redisCursor;
  }

  if (redisCursor === null) {
    return postgresCursor;
  }

  return redisCursor.lastProcessedIndex > postgresCursor.lastProcessedIndex
    ? redisCursor
    : postgresCursor;
};
