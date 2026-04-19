import { NotificationLevel } from '@facebook-automation/shared';
import { AbstractJob } from '../contracts/abstract-job';
import type { StepContext } from '../contracts/step-context';
import type { JobsRegistryService } from '../jobs-registry.service';
import type { JobsRepository } from '../jobs.repository';
import type { NotificationsService } from '../../notifications/notifications.service';
import { ChainOrchestratorService } from './chain-orchestrator.service';
import type { JobOutputService } from './job-output.service';
import type { JobRunnerService } from './job-runner.service';

class ParentJob extends AbstractJob {
  readonly name = 'parent-job';
  readonly timeoutMs = 60_000;
  readonly steps = [];
  readonly onSuccess = ['child-job'];

  async executeStep(_stepName: string, _context: StepContext): Promise<void> {
    return;
  }
}

class ChildJob extends AbstractJob {
  readonly name = 'child-job';
  readonly timeoutMs = 60_000;
  readonly steps = [];

  async executeStep(_stepName: string, _context: StepContext): Promise<void> {
    return;
  }
}

type RedisMock = {
  set: jest.Mock<Promise<'OK' | null>, [string, string, string, number, string]>;
  del: jest.Mock<Promise<number>, [string]>;
};

describe('ChainOrchestratorService', () => {
  let service: ChainOrchestratorService;
  let jobsRegistryService: {
    findByName: jest.Mock<AbstractJob | null, [string]>;
  };
  let jobsRepository: {
    findChainedChildRun: jest.Mock<Promise<null>, [string, string]>;
  };
  let jobRunnerService: {
    run: jest.Mock<Promise<string>, [AbstractJob, unknown]>;
  };
  let jobOutputService: {
    getOutput: jest.Mock<Promise<Record<string, unknown>>, [string]>;
  };
  let notificationsService: {
    notify: jest.Mock<Promise<void>, [unknown]>;
  };
  let redis: RedisMock;

  beforeEach(() => {
    jobsRegistryService = {
      findByName: jest.fn(),
    };
    jobsRepository = {
      findChainedChildRun: jest.fn().mockResolvedValue(null),
    };
    jobRunnerService = {
      run: jest.fn().mockResolvedValue('child-run-1'),
    };
    jobOutputService = {
      getOutput: jest.fn().mockResolvedValue({ source: 'parent' }),
    };
    notificationsService = {
      notify: jest.fn().mockResolvedValue(undefined),
    };
    redis = {
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };

    service = new ChainOrchestratorService(
      jobsRegistryService as unknown as JobsRegistryService,
      jobsRepository as unknown as JobsRepository,
      jobRunnerService as unknown as JobRunnerService,
      jobOutputService as unknown as JobOutputService,
      notificationsService as unknown as NotificationsService,
      redis as never,
    );
  });

  it('dispatches a child job once after successful completion', async () => {
    jobsRegistryService.findByName.mockReturnValue(new ChildJob());

    await service.dispatchOnSuccess(new ParentJob(), 'run-1');

    expect(jobRunnerService.run).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'child-job' }),
      {
        triggerSource: 'chain',
        parentRunId: 'run-1',
        payload: { source: 'parent' },
      },
    );
  });

  it('skips duplicate dispatch when the dedup key already exists', async () => {
    redis.set.mockResolvedValueOnce(null);

    await service.dispatchOnSuccess(new ParentJob(), 'run-1');

    expect(jobRunnerService.run).not.toHaveBeenCalled();
  });

  it('notifies when child dispatch fails', async () => {
    jobsRegistryService.findByName.mockReturnValue(null);

    await service.dispatchOnSuccess(new ParentJob(), 'run-1');

    expect(notificationsService.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'job.chain_dispatch_failed',
        level: NotificationLevel.ERROR,
      }),
    );
  });
});
