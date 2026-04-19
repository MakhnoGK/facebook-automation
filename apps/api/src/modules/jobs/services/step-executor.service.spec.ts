import { AbstractJob } from '../contracts/abstract-job';
import type { StepContext } from '../contracts/step-context';
import { JobCancelledError } from '../errors/job-cancelled.error';
import { JobTimeoutError } from '../errors/job-timeout.error';
import type { JobCancellationService } from './job-cancellation.service';
import type { JobOutputService } from './job-output.service';
import type { JobStepStateService } from './job-step-state.service';
import type { ResumeManagerService } from './resume-manager.service';
import { StepExecutorService } from './step-executor.service';

class ProgressJob extends AbstractJob {
  readonly name = 'progress-job';
  readonly timeoutMs = 10_000;
  readonly steps = [{ name: 'prepare', order: 1, resumeable: true }];

  async executeStep(stepName: string, context: StepContext): Promise<void> {
    if (stepName !== 'prepare') {
      throw new Error('unexpected step');
    }

    await context.setItemsTotal(2);
    await context.saveProgress({
      itemsDone: 1,
      itemsTotal: 2,
      cursor: { lastProcessedIndex: 0 },
    });
    await context.mergeOutput({ prepared: true });
  }
}

type JobStepStateServiceMock = {
  findStep: jest.Mock<Promise<{ id: string; status: string } | null>, [string, string]>;
  markRunning: jest.Mock<Promise<{ id: string }>, [string, string]>;
  setItemsTotal: jest.Mock<Promise<void>, [string, string, number]>;
  markFailed: jest.Mock<Promise<void>, [string, string, string]>;
};

type JobCancellationServiceMock = {
  registerController: jest.Mock<void, [string, AbortController]>;
  unregisterController: jest.Mock<void, [string]>;
  throwIfCancellationRequested: jest.Mock<Promise<void>, [string]>;
};

type JobOutputServiceMock = {
  setOutput: jest.Mock<Promise<void>, [string, Record<string, unknown> | null]>;
  mergeOutput: jest.Mock<Promise<void>, [string, Record<string, unknown>]>;
  getOutput: jest.Mock<Promise<Record<string, unknown> | null>, [string]>;
};

type ResumeManagerServiceMock = {
  loadCursor: jest.Mock<Promise<unknown>, [string, unknown]>;
  saveProgress: jest.Mock<Promise<void>, [string, string, unknown]>;
  completeStep: jest.Mock<Promise<void>, [string, string, unknown]>;
};

describe('StepExecutorService', () => {
  let service: StepExecutorService;
  let jobStepStateService: JobStepStateServiceMock;
  let jobCancellationService: JobCancellationServiceMock;
  let jobOutputService: JobOutputServiceMock;
  let resumeManagerService: ResumeManagerServiceMock;

  beforeEach(() => {
    jobStepStateService = {
      findStep: jest.fn().mockResolvedValue({ id: 'step-1', status: 'pending' }),
      markRunning: jest.fn().mockResolvedValue({ id: 'step-1' }),
      setItemsTotal: jest.fn().mockResolvedValue(undefined),
      markFailed: jest.fn().mockResolvedValue(undefined),
    };
    jobCancellationService = {
      registerController: jest.fn(),
      unregisterController: jest.fn(),
      throwIfCancellationRequested: jest.fn().mockResolvedValue(undefined),
    };
    jobOutputService = {
      setOutput: jest.fn().mockResolvedValue(undefined),
      mergeOutput: jest.fn().mockResolvedValue(undefined),
      getOutput: jest.fn().mockResolvedValue({ prepared: true }),
    };
    resumeManagerService = {
      loadCursor: jest.fn().mockResolvedValue(null),
      saveProgress: jest.fn().mockResolvedValue(undefined),
      completeStep: jest.fn().mockResolvedValue(undefined),
    };

    service = new StepExecutorService(
      jobStepStateService as unknown as JobStepStateService,
      jobCancellationService as unknown as JobCancellationService,
      jobOutputService as unknown as JobOutputService,
      resumeManagerService as unknown as ResumeManagerService,
    );
  });

  it('runs steps and persists progress/output through the context helpers', async () => {
    const result = await service.execute(new ProgressJob(), {
      jobRunId: 'run-1',
      timeoutMs: 1_000,
    });

    expect(jobStepStateService.markRunning).toHaveBeenCalledWith(
      'run-1',
      'prepare',
    );
    expect(jobStepStateService.setItemsTotal).toHaveBeenCalledWith(
      'run-1',
      'prepare',
      2,
    );
    expect(resumeManagerService.saveProgress).toHaveBeenCalledWith(
      'run-1',
      'prepare',
      expect.objectContaining({
        itemsDone: 1,
        itemsTotal: 2,
      }),
    );
    expect(jobOutputService.mergeOutput).toHaveBeenCalledWith('run-1', {
      prepared: true,
    });
    expect(resumeManagerService.completeStep).toHaveBeenCalled();
    expect(result).toEqual({ prepared: true });
  });

  it('marks a step as failed when cancellation is requested', async () => {
    jobCancellationService.throwIfCancellationRequested
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new JobCancelledError('cancelled by spec'));

    await expect(
      service.execute(new ProgressJob(), {
        jobRunId: 'run-2',
        timeoutMs: 1_000,
      }),
    ).rejects.toBeInstanceOf(JobCancelledError);

    expect(jobStepStateService.markFailed).toHaveBeenCalledWith(
      'run-2',
      'prepare',
      'cancelled by spec',
    );
  });

  it('raises timeout when a step observes an expired signal', async () => {
    class TimeoutJob extends AbstractJob {
      readonly name = 'timeout-job';
      readonly timeoutMs = 1;
      readonly steps = [{ name: 'prepare', order: 1 }];

      async executeStep(_stepName: string, context: StepContext): Promise<void> {
        await new Promise((resolve) => setTimeout(resolve, 5));
        await context.throwIfCancelled();
      }
    }

    await expect(
      service.execute(new TimeoutJob(), {
        jobRunId: 'run-3',
        timeoutMs: 1,
      }),
    ).rejects.toBeInstanceOf(JobTimeoutError);

    expect(jobStepStateService.markFailed).toHaveBeenCalledWith(
      'run-3',
      'prepare',
      'Job exceeded timeout 1ms',
    );
  });
});
