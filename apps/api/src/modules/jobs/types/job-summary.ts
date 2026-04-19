import type { JobRunEntity } from '../entities/job-run.entity';

export interface JobSummary {
  name: string;
  enabled: boolean;
  frozen: boolean;
  cronExpression: string | null;
  timeoutMs: number | null;
  nextRunAt: Date | null;
  lastRun: JobRunEntity | null;
  runningRunId: string | null;
}
