import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';

describe('JobsController', () => {
  let controller: JobsController;
  let jobsService: {
    runNow: jest.Mock<Promise<{ jobRunId: string }>, [string, Record<string, unknown> | undefined]>;
  };

  beforeEach(async () => {
    jobsService = {
      runNow: jest.fn().mockResolvedValue({ jobRunId: 'run-1' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [JobsController],
      providers: [
        {
          provide: JobsService,
          useValue: jobsService,
        },
        {
          provide: ApiKeyGuard,
          useValue: {
            canActivate: jest.fn(() => true),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(() => ({
              internalApiKey: 'test-key',
            })),
          },
        },
      ],
    }).compile();

    controller = module.get(JobsController);
  });

  it('delegates manual run requests to the jobs service', async () => {
    const result = await controller.runNow('internal-runtime-demo', {
      payload: { totalItems: 2 },
    });

    expect(jobsService.runNow).toHaveBeenCalledWith('internal-runtime-demo', {
      totalItems: 2,
    });
    expect(result).toEqual({ jobRunId: 'run-1' });
  });

  it('applies the admin api key guard on the controller', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      JobsController,
    ) as Array<new (...args: never[]) => unknown>;

    expect(guards).toContain(ApiKeyGuard);
  });
});
