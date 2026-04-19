import { registerAs } from '@nestjs/config';

export interface TopicReviewConfig {
  webSearchEnabled: boolean;
  lookbackHours: number;
  suggestionTtlHours: number;
  cronExpression: string;
  cronEnabled: boolean;
}

const parseIntegerWithDefault = (
  value: string | undefined,
  defaultValue: number,
): number => {
  if (!value) {
    return defaultValue;
  }

  const parsedValue = Number.parseInt(value, 10);

  return Number.isNaN(parsedValue) ? defaultValue : parsedValue;
};

export const topicReviewConfig = registerAs(
  'topicReview',
  (): TopicReviewConfig => ({
    webSearchEnabled: process.env['ANTHROPIC_WEB_SEARCH_ENABLED'] !== 'false',
    lookbackHours: parseIntegerWithDefault(
      process.env['TOPIC_REVIEW_LOOKBACK_HOURS'],
      48,
    ),
    suggestionTtlHours: parseIntegerWithDefault(
      process.env['TOPIC_SUGGESTION_TTL_HOURS'],
      48,
    ),
    cronExpression: process.env['TOPIC_REVIEW_CRON'] ?? '0 6 * * *',
    cronEnabled: process.env['TOPIC_REVIEW_CRON_ENABLED'] !== 'false',
  }),
);
