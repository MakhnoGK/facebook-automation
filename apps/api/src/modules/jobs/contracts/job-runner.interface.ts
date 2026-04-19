import type { AbstractJob } from './abstract-job';

export type JobTriggerSource = 'cron' | 'manual' | 'chain' | 'http';
export type JobRunStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timed_out';
export type JobStepStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'skipped';

export interface RunJobOptions {
  triggerSource: JobTriggerSource;
  parentRunId?: string;
  payload?: Record<string, unknown>;
}

export interface IJobRunner {
  run(job: AbstractJob, options: RunJobOptions): Promise<string>;
}
