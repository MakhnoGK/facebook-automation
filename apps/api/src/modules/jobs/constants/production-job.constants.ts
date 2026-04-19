export const PRODUCTION_JOB_NAMES = {
  ARXIV_COLLECTOR: 'arxiv-collector',
  NASA_COLLECTOR: 'nasa-collector',
  TOPIC_REVIEWER: 'topic-reviewer',
  CONTENT_GENERATOR: 'content-generator',
  IMAGE_GENERATOR: 'image-generator',
  CONTENT_SCORER: 'content-scorer',
} as const;

export interface JobDefaultConfig {
  cronExpression: string | null;
  timeoutMs: number | null;
}

export const DEFAULT_JOB_CONFIGS: Record<string, JobDefaultConfig> = {
  [PRODUCTION_JOB_NAMES.ARXIV_COLLECTOR]: {
    cronExpression: '0 5 * * *',
    timeoutMs: 30 * 60 * 1000,
  },
  [PRODUCTION_JOB_NAMES.NASA_COLLECTOR]: {
    cronExpression: '0 5 * * *',
    timeoutMs: 30 * 60 * 1000,
  },
  [PRODUCTION_JOB_NAMES.TOPIC_REVIEWER]: {
    cronExpression: '0 6 * * *',
    timeoutMs: 60 * 60 * 1000,
  },
  [PRODUCTION_JOB_NAMES.CONTENT_GENERATOR]: {
    cronExpression: null,
    timeoutMs: 60 * 60 * 1000,
  },
  [PRODUCTION_JOB_NAMES.IMAGE_GENERATOR]: {
    cronExpression: null,
    timeoutMs: 60 * 60 * 1000,
  },
  [PRODUCTION_JOB_NAMES.CONTENT_SCORER]: {
    cronExpression: null,
    timeoutMs: 60 * 60 * 1000,
  },
};
