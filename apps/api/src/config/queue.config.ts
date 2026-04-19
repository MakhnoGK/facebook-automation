import { registerAs } from '@nestjs/config';

export interface QueueConfig {
  redisUrl: string;
  redisPassword: string;
  defaultJobTimeoutMs: number;
}

export const queueConfig = registerAs(
  'queue',
  (): QueueConfig => ({
    redisUrl: process.env['REDIS_URL'] ?? 'redis://localhost:6379',
    redisPassword: process.env['REDIS_PASSWORD'] ?? '',
    defaultJobTimeoutMs: parseInteger(
      process.env['JOB_TIMEOUT_MS'],
      3_600_000,
    ),
  }),
);

const parseInteger = (value: string | undefined, fallback: number): number => {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);

  return Number.isNaN(parsed) ? fallback : parsed;
};
