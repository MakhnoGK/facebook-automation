import type { StepDefinition } from '../contracts/step-definition';
import type { JobStepStateService } from './job-step-state.service';
import { ResumeManagerService } from './resume-manager.service';

type RedisMock = {
  get: jest.Mock<Promise<string | null>, [string]>;
  set: jest.Mock<Promise<'OK'>, [string, string, string, number]>;
  del: jest.Mock<Promise<number>, [string]>;
};

type JobStepStateServiceMock = {
  findStep: jest.Mock<Promise<{ cursor: Record<string, unknown> | null } | null>, [string, string]>;
  saveProgress: jest.Mock<Promise<void>, [string, string, unknown]>;
  markCompleted: jest.Mock<Promise<void>, [string, string, unknown]>;
};

describe('ResumeManagerService', () => {
  let service: ResumeManagerService;
  let redis: RedisMock;
  let jobStepStateService: JobStepStateServiceMock;

  beforeEach(() => {
    redis = {
      get: jest.fn(),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };
    jobStepStateService = {
      findStep: jest.fn(),
      saveProgress: jest.fn().mockResolvedValue(undefined),
      markCompleted: jest.fn().mockResolvedValue(undefined),
    };

    service = new ResumeManagerService(
      jobStepStateService as unknown as JobStepStateService,
      redis as never,
    );
  });

  it('returns the freshest cursor between Postgres and Redis', async () => {
    const step: StepDefinition = {
      name: 'prepare',
      order: 1,
      resumeable: true,
    };

    jobStepStateService.findStep.mockResolvedValueOnce({
      cursor: { lastProcessedIndex: 2 },
    });
    redis.get.mockResolvedValueOnce(
      JSON.stringify({ lastProcessedIndex: 4, metadata: { source: 'redis' } }),
    );

    const result = await service.loadCursor('run-1', step);

    expect(result).toEqual({
      lastProcessedIndex: 4,
      metadata: { source: 'redis' },
    });
  });

  it('ignores cursor loading for non-resumeable steps', async () => {
    const step: StepDefinition = {
      name: 'finalize',
      order: 2,
    };

    const result = await service.loadCursor('run-1', step);

    expect(result).toBeNull();
    expect(jobStepStateService.findStep).not.toHaveBeenCalled();
    expect(redis.get).not.toHaveBeenCalled();
  });
});
