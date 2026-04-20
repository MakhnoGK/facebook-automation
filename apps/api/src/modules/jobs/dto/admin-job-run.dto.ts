export interface AdminJobRunListItemDto {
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

export interface AdminJobStepDto {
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

export interface AdminJobRunChildDto {
  id: string;
  jobName: string;
  status: string;
  triggerSource: string;
  createdAt: string;
}

export interface AdminJobRunDetailDto extends AdminJobRunListItemDto {
  output: Record<string, unknown> | null;
  steps: AdminJobStepDto[];
  parentRun: {
    id: string;
    jobName: string;
    status: string;
  } | null;
  childRuns: AdminJobRunChildDto[];
  isCancellable: boolean;
  isResumeCandidate: boolean;
}
