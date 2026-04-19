import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import type { QueueConfig } from '../../../config/queue.config';
import type { AbstractJob } from '../contracts/abstract-job';
import type { IJobRunner, RunJobOptions } from '../contracts/job-runner.interface';
import { JobsRepository } from '../jobs.repository';
import { QueueRegistryService } from '../../queue/queue-registry.service';
import type { JobQueuePayload } from '../types/job-queue-payload';
import { JobRunStateService } from './job-run-state.service';

@Injectable()
export class JobRunnerService implements IJobRunner {
  constructor(
    private readonly jobsRepository: JobsRepository,
    private readonly queueRegistryService: QueueRegistryService,
    private readonly jobRunStateService: JobRunStateService,
    private readonly configService: ConfigService<{ queue: QueueConfig }, true>,
  ) {}

  async run(job: AbstractJob, options: RunJobOptions): Promise<string> {
    await this.jobsRepository.ensureConfigsExist([job.name]);

    const [config, activeRun] = await Promise.all([
      this.jobsRepository.findConfig(job.name),
      this.jobsRepository.findActiveRun(job.name),
    ]);

    if (config !== null && !config.enabled) {
      throw new ConflictException(`Job "${job.name}" is disabled`);
    }

    if (activeRun !== null) {
      throw new ConflictException(
        `Job "${job.name}" already has an active run (${activeRun.id})`,
      );
    }

    const timeoutMs = this.resolveTimeoutMs(job, config?.timeoutMs ?? null);
    const run = await this.jobRunStateService.initializeRun(
      job,
      options,
      timeoutMs,
    );
    const payload: JobQueuePayload = {
      jobName: job.name,
      jobRunId: run.id,
      triggerSource: options.triggerSource,
      ...(options.parentRunId === undefined
        ? {}
        : { parentRunId: options.parentRunId }),
      ...(options.payload === undefined ? {} : { payload: options.payload }),
    };

    try {
      const bullJob = await this.getQueue(job).add(job.name, payload, {
        jobId: run.id,
        removeOnComplete: {
          count: 100,
        },
        removeOnFail: {
          count: 100,
        },
      });

      await this.jobRunStateService.attachBullJobId(run.id, String(bullJob.id));

      return run.id;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      await this.jobRunStateService.markFailed(run.id, message);
      throw error;
    }
  }

  resolveTimeoutMs(
    job: AbstractJob,
    configuredTimeoutMs: number | null,
  ): number {
    if (configuredTimeoutMs !== null) {
      return configuredTimeoutMs;
    }

    if (job.timeoutMs > 0) {
      return job.timeoutMs;
    }

    return this.configService.get('queue', { infer: true }).defaultJobTimeoutMs;
  }

  private getQueue(job: AbstractJob): Queue<JobQueuePayload> {
    return this.queueRegistryService.getQueue(job.name);
  }
}
