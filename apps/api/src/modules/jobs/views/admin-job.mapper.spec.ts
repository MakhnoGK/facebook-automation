import type { JobRunEntity } from '../entities/job-run.entity';
import type { JobStepEntity } from '../entities/job-step.entity';
import type { JobSummary } from '../types/job-summary';
import {
  resolveActionFlags,
  resolveLifecycleStatus,
  toAdminJobRunDetail,
  toAdminJobSummary,
} from './admin-job.mapper';

const buildRun = (overrides: Partial<JobRunEntity> = {}): JobRunEntity =>
  ({
    id: 'run-1',
    jobName: 'arxiv-collector',
    status: 'completed',
    triggerSource: 'cron',
    parentRunId: null,
    parentRun: null,
    steps: [],
    startedAt: new Date('2026-04-20T05:00:00Z'),
    finishedAt: new Date('2026-04-20T05:00:05Z'),
    timeoutAt: null,
    error: null,
    output: null,
    bullJobId: 'bull-1',
    createdAt: new Date('2026-04-20T05:00:00Z'),
    ...overrides,
  }) as JobRunEntity;

const buildStep = (overrides: Partial<JobStepEntity> = {}): JobStepEntity =>
  ({
    id: 'step-1',
    jobRunId: 'run-1',
    jobRun: {} as JobRunEntity,
    stepName: 'fetch',
    stepOrder: 0,
    status: 'completed',
    itemsTotal: 10,
    itemsDone: 10,
    cursor: null,
    startedAt: new Date('2026-04-20T05:00:00Z'),
    finishedAt: new Date('2026-04-20T05:00:02Z'),
    error: null,
    ...overrides,
  }) as JobStepEntity;

describe('admin-job.mapper', () => {
  describe('resolveLifecycleStatus', () => {
    it('returns frozen when job is frozen regardless of last run', () => {
      const summary: JobSummary = {
        name: 'arxiv-collector',
        enabled: true,
        frozen: true,
        cronExpression: '0 5 * * *',
        timeoutMs: null,
        nextRunAt: null,
        lastRun: buildRun({ status: 'failed' }),
        runningRunId: null,
      };

      expect(resolveLifecycleStatus(summary)).toBe('frozen');
    });

    it('returns running when there is a running run', () => {
      const summary: JobSummary = {
        name: 'arxiv-collector',
        enabled: true,
        frozen: false,
        cronExpression: null,
        timeoutMs: null,
        nextRunAt: null,
        lastRun: buildRun({ status: 'running' }),
        runningRunId: 'run-1',
      };

      expect(resolveLifecycleStatus(summary)).toBe('running');
    });

    it('returns idle when there is no last run', () => {
      const summary: JobSummary = {
        name: 'arxiv-collector',
        enabled: true,
        frozen: false,
        cronExpression: null,
        timeoutMs: null,
        nextRunAt: null,
        lastRun: null,
        runningRunId: null,
      };

      expect(resolveLifecycleStatus(summary)).toBe('idle');
    });
  });

  describe('resolveActionFlags', () => {
    it('allows freeze when job is scheduled and not frozen', () => {
      const summary: JobSummary = {
        name: 'arxiv-collector',
        enabled: true,
        frozen: false,
        cronExpression: '0 5 * * *',
        timeoutMs: null,
        nextRunAt: null,
        lastRun: null,
        runningRunId: null,
      };

      expect(resolveActionFlags(summary)).toEqual({
        canRunNow: true,
        canFreeze: true,
        canUnfreeze: false,
        canCancel: false,
      });
    });

    it('allows cancel but blocks run when running', () => {
      const summary: JobSummary = {
        name: 'arxiv-collector',
        enabled: true,
        frozen: false,
        cronExpression: '0 5 * * *',
        timeoutMs: null,
        nextRunAt: null,
        lastRun: buildRun({ status: 'running' }),
        runningRunId: 'run-1',
      };

      expect(resolveActionFlags(summary)).toEqual({
        canRunNow: false,
        canFreeze: true,
        canUnfreeze: false,
        canCancel: true,
      });
    });

    it('allows unfreeze only when frozen', () => {
      const summary: JobSummary = {
        name: 'arxiv-collector',
        enabled: true,
        frozen: true,
        cronExpression: '0 5 * * *',
        timeoutMs: null,
        nextRunAt: null,
        lastRun: null,
        runningRunId: null,
      };

      expect(resolveActionFlags(summary)).toEqual({
        canRunNow: true,
        canFreeze: false,
        canUnfreeze: true,
        canCancel: false,
      });
    });
  });

  describe('toAdminJobSummary', () => {
    it('converts dates to ISO strings and derives duration', () => {
      const summary: JobSummary = {
        name: 'arxiv-collector',
        enabled: true,
        frozen: false,
        cronExpression: '0 5 * * *',
        timeoutMs: 60_000,
        nextRunAt: new Date('2026-04-21T05:00:00Z'),
        lastRun: buildRun(),
        runningRunId: null,
      };

      const dto = toAdminJobSummary(summary);

      expect(dto.nextRunAt).toBe('2026-04-21T05:00:00.000Z');
      expect(dto.lastRun?.durationMs).toBe(5000);
      expect(dto.status).toBe('completed');
    });
  });

  describe('toAdminJobRunDetail', () => {
    it('flags cancellable and non-resumable when run is queued', () => {
      const dto = toAdminJobRunDetail({
        run: buildRun({ status: 'queued' }),
        steps: [],
        parentRun: null,
        childRuns: [],
      });

      expect(dto.isCancellable).toBe(true);
      expect(dto.isResumeCandidate).toBe(false);
    });

    it('marks a failed run with a failed step that has cursor as resume candidate', () => {
      const dto = toAdminJobRunDetail({
        run: buildRun({ status: 'failed' }),
        steps: [
          buildStep({
            status: 'failed',
            cursor: { lastProcessedIndex: 3 },
          }),
        ],
        parentRun: null,
        childRuns: [],
      });

      expect(dto.isResumeCandidate).toBe(true);
      expect(dto.isCancellable).toBe(false);
    });

    it('includes parent and child run links', () => {
      const parent = buildRun({ id: 'parent', jobName: 'topic-reviewer' });
      const child = buildRun({ id: 'child', jobName: 'content-generator' });

      const dto = toAdminJobRunDetail({
        run: buildRun({ parentRunId: 'parent' }),
        steps: [],
        parentRun: parent,
        childRuns: [child],
      });

      expect(dto.parentRun).toEqual({
        id: 'parent',
        jobName: 'topic-reviewer',
        status: 'completed',
      });
      expect(dto.childRuns).toHaveLength(1);
      expect(dto.childRuns[0]?.id).toBe('child');
    });
  });
});
