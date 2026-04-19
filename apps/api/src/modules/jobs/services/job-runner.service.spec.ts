import { ConflictException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { QueueConfig } from '../../../config/queue.config';
import { AbstractJob } from '../contracts/abstract-job';
import type { StepContext } from '../contracts/step-context';
import type { JobsRepository } from '../jobs.repository';
import type { QueueRegistryService } from '../../queue/queue-registry.service';
import { JobRunnerService } from './job-runner.service';
import type { JobRunStateService } from './job-run-state.service';

class TestJob extends AbstractJob {
  readonly name = 'test-job';
  readonly steps = [{ name: 'step-1', order: 1 }];
  readonly timeoutMs = 45_000;

  async executeStep(_stepName: string, _context: StepContext): Promise<void> {
    return;
  }
}

type JobsRepositoryMock = {
  ensureConfigsExist: jest.Mock<Promise<void>, [string[]]>;
  findConfig: jest.Mock<Promise<{ enabled: boolean; timeoutMs: number | null } | null>, [string]>;
  findActiveRun: jest.Mock<Promise<{ id: string } | null>, [string]>;
};

type QueueRegistryServiceMock = {
  getQueue: jest.Mock<
    { add: jest.Mock<Promise<{ id: string }>, [string, unknown, unknown]> },
    [string]
  >;
};

type JobRunStateServiceMock = {
  initializeRun: jest.Mock<Promise<{ id: string }>, [AbstractJob, unknown, number]>;
  attachBullJobId: jest.Mock<Promise<void>, [string, string]>;
  markFailed: jest.Mock<Promise<void>, [string, string]>;
};

describe('JobRunnerService', () => {
  let service: JobRunnerService;
  let jobsRepository: JobsRepositoryMock;
  let queueRegistryService: QueueRegistryServiceMock;
  let jobRunStateService: JobRunStateServiceMock;

  beforeEach(() => {
    jobsRepository = {
      ensureConfigsExist: jest.fn().mockResolvedValue(undefined),
      findConfig: jest.fn().mockResolvedValue(null),
      findActiveRun: jest.fn().mockResolvedValue(null),
    };
    queueRegistryService = {
      getQueue: jest.fn(),
    };
    jobRunStateService = {
      initializeRun: jest.fn().mockResolvedValue({ id: 'run-1' }),
      attachBullJobId: jest.fn().mockResolvedValue(undefined),
      markFailed: jest.fn().mockResolvedValue(undefined),
    };

    service = new JobRunnerService(
      jobsRepository as unknown as JobsRepository,
      queueRegistryService as unknown as QueueRegistryService,
      jobRunStateService as unknown as JobRunStateService,
      {
        get: jest.fn(() => ({
          defaultJobTimeoutMs: 3_600_000,
        })),
      } as unknown as ConfigService<{ queue: QueueConfig }, true>,
    );
  });

  it('creates a queued run and enqueues the BullMQ job payload', async () => {
    const job = new TestJob();
    const add = jest.fn().mockResolvedValue({ id: 'bull-1' });
    queueRegistryService.getQueue.mockReturnValue({ add });

    const result = await service.run(job, {
      triggerSource: 'manual',
      payload: { source: 'spec' },
    });

    expect(jobsRepository.ensureConfigsExist).toHaveBeenCalledWith([job.name]);
    expect(jobRunStateService.initializeRun).toHaveBeenCalledWith(
      job,
      {
        triggerSource: 'manual',
        payload: { source: 'spec' },
      },
      45_000,
    );
    expect(add).toHaveBeenCalledWith(
      job.name,
      {
        jobName: job.name,
        jobRunId: 'run-1',
        triggerSource: 'manual',
        payload: { source: 'spec' },
      },
      expect.objectContaining({
        jobId: 'run-1',
      }),
    );
    expect(jobRunStateService.attachBullJobId).toHaveBeenCalledWith(
      'run-1',
      'bull-1',
    );
    expect(result).toBe('run-1');
  });

  it('blocks a new run when another run is already active', async () => {
    jobsRepository.findActiveRun.mockResolvedValueOnce({ id: 'run-active' });

    await expect(
      service.run(new TestJob(), { triggerSource: 'manual' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
