import type { JobRunEntity } from '../entities/job-run.entity';
import type { JobStepEntity } from '../entities/job-step.entity';
import type { JobSummary } from '../types/job-summary';
import type {
  AdminJobActionFlagsDto,
  AdminJobLastRunDto,
  AdminJobLifecycleStatus,
  AdminJobSummaryDto,
} from '../dto/admin-job-summary.dto';
import type {
  AdminJobRunChildDto,
  AdminJobRunDetailDto,
  AdminJobRunListItemDto,
  AdminJobStepDto,
} from '../dto/admin-job-run.dto';

const CANCELLABLE_STATUSES = new Set(['queued', 'running']);
const RESUMEABLE_STATUSES = new Set(['failed', 'timed_out']);

export const toIsoString = (value: Date | null | undefined): string | null => {
  if (value === null || value === undefined) {
    return null;
  }

  return value.toISOString();
};

export const computeDurationMs = (
  startedAt: Date | null,
  finishedAt: Date | null,
): number | null => {
  if (startedAt === null || finishedAt === null) {
    return null;
  }

  return finishedAt.getTime() - startedAt.getTime();
};

export const toAdminLastRun = (
  run: JobRunEntity | null,
): AdminJobLastRunDto | null => {
  if (run === null) {
    return null;
  }

  return {
    id: run.id,
    status: run.status,
    triggerSource: run.triggerSource,
    startedAt: toIsoString(run.startedAt),
    finishedAt: toIsoString(run.finishedAt),
    durationMs: computeDurationMs(run.startedAt, run.finishedAt),
    error: run.error,
  };
};

export const resolveLifecycleStatus = (
  summary: JobSummary,
): AdminJobLifecycleStatus => {
  if (summary.frozen) {
    return 'frozen';
  }

  if (summary.runningRunId !== null) {
    return 'running';
  }

  const lastStatus = summary.lastRun?.status;

  switch (lastStatus) {
    case 'running':
      return 'running';
    case 'queued':
      return 'queued';
    case 'failed':
      return 'failed';
    case 'cancelled':
      return 'cancelled';
    case 'timed_out':
      return 'timed_out';
    case 'completed':
      return 'completed';
    default:
      return 'idle';
  }
};

export const resolveActionFlags = (
  summary: JobSummary,
): AdminJobActionFlagsDto => {
  const isRunning = summary.runningRunId !== null;
  const isScheduled = (summary.cronExpression ?? '').trim() !== '';

  return {
    canRunNow: !isRunning,
    canFreeze: isScheduled && !summary.frozen,
    canUnfreeze: isScheduled && summary.frozen,
    canCancel: isRunning,
  };
};

export const toAdminJobSummary = (summary: JobSummary): AdminJobSummaryDto => ({
  name: summary.name,
  enabled: summary.enabled,
  frozen: summary.frozen,
  cronExpression: summary.cronExpression,
  timeoutMs: summary.timeoutMs,
  status: resolveLifecycleStatus(summary),
  nextRunAt: toIsoString(summary.nextRunAt),
  lastRun: toAdminLastRun(summary.lastRun),
  runningRunId: summary.runningRunId,
  actions: resolveActionFlags(summary),
});

export const toAdminJobRunListItem = (
  run: JobRunEntity,
): AdminJobRunListItemDto => ({
  id: run.id,
  jobName: run.jobName,
  status: run.status,
  triggerSource: run.triggerSource,
  parentRunId: run.parentRunId,
  startedAt: toIsoString(run.startedAt),
  finishedAt: toIsoString(run.finishedAt),
  timeoutAt: toIsoString(run.timeoutAt),
  durationMs: computeDurationMs(run.startedAt, run.finishedAt),
  error: run.error,
  createdAt: run.createdAt.toISOString(),
});

export const toAdminJobStep = (step: JobStepEntity): AdminJobStepDto => ({
  id: step.id,
  stepName: step.stepName,
  stepOrder: step.stepOrder,
  status: step.status,
  itemsTotal: step.itemsTotal,
  itemsDone: step.itemsDone,
  cursor: step.cursor,
  startedAt: toIsoString(step.startedAt),
  finishedAt: toIsoString(step.finishedAt),
  durationMs: computeDurationMs(step.startedAt, step.finishedAt),
  error: step.error,
});

interface AdminJobRunDetailInputs {
  run: JobRunEntity;
  steps: JobStepEntity[];
  parentRun: JobRunEntity | null;
  childRuns: JobRunEntity[];
}

export const toAdminJobRunDetail = (
  inputs: AdminJobRunDetailInputs,
): AdminJobRunDetailDto => {
  const base = toAdminJobRunListItem(inputs.run);

  const childRuns: AdminJobRunChildDto[] = inputs.childRuns.map((child) => ({
    id: child.id,
    jobName: child.jobName,
    status: child.status,
    triggerSource: child.triggerSource,
    createdAt: child.createdAt.toISOString(),
  }));

  return {
    ...base,
    output: inputs.run.output,
    steps: inputs.steps.map(toAdminJobStep),
    parentRun:
      inputs.parentRun === null
        ? null
        : {
            id: inputs.parentRun.id,
            jobName: inputs.parentRun.jobName,
            status: inputs.parentRun.status,
          },
    childRuns,
    isCancellable: CANCELLABLE_STATUSES.has(inputs.run.status),
    isResumeCandidate:
      RESUMEABLE_STATUSES.has(inputs.run.status) &&
      inputs.steps.some(
        (step) =>
          (step.status === 'failed' || step.status === 'running') &&
          step.cursor !== null,
      ),
  };
};
