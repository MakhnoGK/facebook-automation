export type JobLifecycleStatus =
  | 'idle'
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timed_out'
  | 'frozen';

export type JobRunStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timed_out';

export type JobTriggerSource = 'cron' | 'manual' | 'chain' | 'http';

export interface JobActionFlags {
  canRunNow: boolean;
  canFreeze: boolean;
  canUnfreeze: boolean;
  canCancel: boolean;
}

export interface JobLastRun {
  id: string;
  status: string;
  triggerSource: string;
  startedAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
  error: string | null;
}

export interface JobSummary {
  name: string;
  enabled: boolean;
  frozen: boolean;
  cronExpression: string | null;
  timeoutMs: number | null;
  status: JobLifecycleStatus;
  nextRunAt: string | null;
  lastRun: JobLastRun | null;
  runningRunId: string | null;
  actions: JobActionFlags;
}

export interface JobRunListItem {
  id: string;
  jobName: string;
  status: string;
  triggerSource: string;
  parentRunId: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  timeoutAt: string | null;
  durationMs: number | null;
  error: string | null;
  createdAt: string;
}

export interface JobStep {
  id: string;
  stepName: string;
  stepOrder: number;
  status: string;
  itemsTotal: number | null;
  itemsDone: number;
  cursor: Record<string, unknown> | null;
  startedAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
  error: string | null;
}

export interface JobRunChild {
  id: string;
  jobName: string;
  status: string;
  triggerSource: string;
  createdAt: string;
}

export interface JobRunDetail extends JobRunListItem {
  output: Record<string, unknown> | null;
  steps: JobStep[];
  parentRun: {
    id: string;
    jobName: string;
    status: string;
  } | null;
  childRuns: JobRunChild[];
  isCancellable: boolean;
  isResumeCandidate: boolean;
}

export interface ListRunsFilters {
  status?: JobRunStatus;
  triggerSource?: JobTriggerSource;
  limit?: number;
  before?: string;
  after?: string;
}
