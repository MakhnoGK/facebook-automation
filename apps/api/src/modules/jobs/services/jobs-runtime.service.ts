import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Worker, type Job as BullJob } from 'bullmq';
import { NotificationLevel } from '@facebook-automation/shared';
import type IORedis from 'ioredis';
import { JOB_TRIGGER_DISPATCH_NAME } from '../constants/job-queue.constants';
import type { AbstractJob } from '../contracts/abstract-job';
import { JobCancelledError } from '../errors/job-cancelled.error';
import { JobLockNotAcquiredError } from '../errors/job-lock-not-acquired.error';
import { JobTimeoutError } from '../errors/job-timeout.error';
import { JobsRegistryService } from '../jobs-registry.service';
import { JobsRepository } from '../jobs.repository';
import type { JobQueuePayload } from '../types/job-queue-payload';
import { REDIS_CONNECTION_TOKEN } from '../../queue/queue.constants';
import { NotificationsService } from '../../notifications/notifications.service';
import { ChainOrchestratorService } from './chain-orchestrator.service';
import { JobCancellationService } from './job-cancellation.service';
import { JobLockService } from './job-lock.service';
import { JobOutputService } from './job-output.service';
import { JobRunnerService } from './job-runner.service';
import { JobRunStateService } from './job-run-state.service';
import { JobsSchedulerService } from './jobs-scheduler.service';
import { StepExecutorService } from './step-executor.service';

@Injectable()
export class JobsRuntimeService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsRuntimeService.name);
  private readonly workers = new Map<string, Worker<JobQueuePayload>>();

  constructor(
    private readonly jobsRegistryService: JobsRegistryService,
    private readonly jobsRepository: JobsRepository,
    private readonly jobRunnerService: JobRunnerService,
    private readonly jobRunStateService: JobRunStateService,
    private readonly stepExecutorService: StepExecutorService,
    private readonly jobCancellationService: JobCancellationService,
    private readonly jobLockService: JobLockService,
    private readonly jobOutputService: JobOutputService,
    private readonly chainOrchestratorService: ChainOrchestratorService,
    private readonly jobsSchedulerService: JobsSchedulerService,
    private readonly notificationsService: NotificationsService,
    @Inject(REDIS_CONNECTION_TOKEN)
    private readonly redisConnection: IORedis,
  ) {}

  async onModuleInit(): Promise<void> {
    const jobs = this.jobsRegistryService.getAll();
    await this.jobsRepository.ensureConfigsExist(jobs.map((job) => job.name));

    for (const job of jobs) {
      const worker = new Worker<JobQueuePayload>(
        job.name,
        async (bullJob) => this.processQueueJob(job, bullJob),
        {
          connection: this.redisConnection,
          concurrency: 1,
          removeOnComplete: {
            count: 100,
          },
          removeOnFail: {
            count: 100,
          },
        },
      );

      worker.on('error', (error: Error) => {
        this.logger.error(
          `Worker error for job "${job.name}"`,
          error.stack ?? error.message,
        );
      });

      await worker.waitUntilReady();
      this.workers.set(job.name, worker);
    }

    await this.jobsSchedulerService.syncAll();
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(
      [...this.workers.values()].map(async (worker) => worker.close()),
    );
  }

  private async processQueueJob(
    job: AbstractJob,
    bullJob: BullJob<JobQueuePayload>,
  ): Promise<Record<string, unknown> | null> {
    if (
      bullJob.name === JOB_TRIGGER_DISPATCH_NAME ||
      bullJob.data.jobRunId === undefined
    ) {
      return this.handleScheduledTrigger(job, bullJob.data);
    }

    const payload = bullJob.data;
    const jobRunId = payload.jobRunId;

    if (jobRunId === undefined) {
      return this.handleScheduledTrigger(job, payload);
    }

    return this.jobLockService.withLock(job.name, async () => {
      try {
        const run = await this.jobRunStateService.requireRun(jobRunId);

        if (
          run.status === 'completed' ||
          run.status === 'cancelled' ||
          run.status === 'failed' ||
          run.status === 'timed_out'
        ) {
          return run.output;
        }

        const timeoutMs = this.jobRunnerService.resolveTimeoutMs(
          job,
          (await this.jobsRepository.findConfig(job.name))?.timeoutMs ?? null,
        );
        const runningRun = await this.jobRunStateService.markRunning(
          jobRunId,
        );

        if (runningRun.triggerSource === 'manual') {
          await this.notifyLifecycleEvent(
            'job.started',
            NotificationLevel.INFO,
            `Manual job "${job.name}" started`,
            jobRunId,
          );
        }

        const output = await this.stepExecutorService.execute(job, {
          jobRunId,
          timeoutMs,
          ...(payload.payload === undefined ? {} : { payload: payload.payload }),
        });

        await this.jobRunStateService.markCompleted(jobRunId, output);
        await this.jobCancellationService.clearCancellation(jobRunId);
        await this.notifyLifecycleEvent(
          'job.completed',
          NotificationLevel.INFO,
          `Job "${job.name}" completed`,
          jobRunId,
        );
        await this.chainOrchestratorService.dispatchOnSuccess(
          job,
          jobRunId,
        );

        return output;
      } catch (error) {
        if (error instanceof JobCancelledError) {
          await this.jobRunStateService.markCancelled(
            jobRunId,
            error.message,
          );
          await this.jobCancellationService.clearCancellation(jobRunId);
          await this.notifyLifecycleEvent(
            'job.cancelled',
            NotificationLevel.WARNING,
            `Job "${job.name}" was cancelled`,
            jobRunId,
            error.message,
          );
          return await this.jobOutputService.getOutput(jobRunId);
        }

        if (error instanceof JobTimeoutError) {
          await this.jobRunStateService.markTimedOut(
            jobRunId,
            error.message,
          );
          await this.jobCancellationService.clearCancellation(jobRunId);
          await this.notifyLifecycleEvent(
            'job.timed_out',
            NotificationLevel.ERROR,
            `Job "${job.name}" timed out`,
            jobRunId,
            error.message,
          );
          return await this.jobOutputService.getOutput(jobRunId);
        }

        const message =
          error instanceof Error ? error.message : String(error);
        await this.jobRunStateService.markFailed(jobRunId, message);
        await this.jobCancellationService.clearCancellation(jobRunId);
        await this.notifyLifecycleEvent(
          'job.failed',
          NotificationLevel.ERROR,
          `Job "${job.name}" failed`,
          jobRunId,
          message,
        );
        throw error;
      }
    }).catch(async (error: unknown) => {
      if (error instanceof JobLockNotAcquiredError) {
        this.logger.warn(
          `Skipped duplicated execution attempt for job "${job.name}"`,
        );
        return this.jobOutputService.getOutput(jobRunId);
      }

      throw error;
    });
  }

  private async handleScheduledTrigger(
    job: AbstractJob,
    payload: JobQueuePayload,
  ): Promise<Record<string, unknown> | null> {
    const activeRun = await this.jobsRepository.findActiveRun(job.name);

    if (activeRun !== null) {
      this.logger.warn(
        `Skipped cron dispatch for "${job.name}" because run "${activeRun.id}" is still active`,
      );
      return {
        skipped: true,
        activeRunId: activeRun.id,
      };
    }

    const dispatchedRunId = await this.jobRunnerService.run(job, {
      triggerSource: payload.triggerSource,
      ...(payload.parentRunId === undefined
        ? {}
        : { parentRunId: payload.parentRunId }),
      ...(payload.payload === undefined ? {} : { payload: payload.payload }),
    });

    return { dispatchedRunId };
  }

  private async notifyLifecycleEvent(
    eventKey: string,
    level: NotificationLevel,
    message: string,
    jobRunId: string,
    error?: string,
  ): Promise<void> {
    await this.notificationsService.notify({
      eventKey,
      level,
      message,
      lines: [
        `jobRunId: ${jobRunId}`,
        ...(error === undefined ? [] : [`error: ${error}`]),
      ],
      dedupKey: `${eventKey}:${jobRunId}`,
    });
  }
}
