export type AdminJobLifecycleStatus =
  | 'idle'
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timed_out'
  | 'frozen';

export interface AdminJobActionFlagsDto {
  canRunNow: boolean;
  canFreeze: boolean;
  canUnfreeze: boolean;
  canCancel: boolean;
}

export interface AdminJobLastRunDto {
  id: string;
  status: string;
  triggerSource: string;
  startedAt: string | null;
  finishedAt: string | null;
  durationMs: number | null;
  error: string | null;
}

export interface AdminJobSummaryDto {
  name: string;
  enabled: boolean;
  frozen: boolean;
  cronExpression: string | null;
  timeoutMs: number | null;
  status: AdminJobLifecycleStatus;
  nextRunAt: string | null;
  lastRun: AdminJobLastRunDto | null;
  runningRunId: string | null;
  actions: AdminJobActionFlagsDto;
}
