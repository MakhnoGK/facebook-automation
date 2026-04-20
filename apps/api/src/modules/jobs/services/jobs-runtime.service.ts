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
import type { RedisOptions } from 'ioredis';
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
    await this.verifyRedisConnection();

    const jobs = this.jobsRegistryService.getAll();
    await this.jobsRepository.ensureConfigsExist(jobs.map((job) => job.name));

    // Each Worker needs its own Redis connections (main + blocking).
    // Passing connection OPTIONS (not an IORedis instance) lets BullMQ
    // create and manage dedicated connections per worker.
    const workerConnection = this.buildWorkerConnectionOptions();

    for (const job of jobs) {
      const worker = new Worker<JobQueuePayload>(
        job.name,
        async (bullJob) => this.processQueueJob(job, bullJob),
        {
          connection: workerConnection,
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

      try {
        await Promise.race([
          worker.waitUntilReady(),
          new Promise<never>((_, reject) =>
            setTimeout(
              () =>
                reject(
                  new Error(
                    `Worker "${job.name}" failed to connect to Redis within 15 s`,
                  ),
                ),
              15_000,
            ),
          ),
        ]);
      } catch (error) {
        await worker.close().catch(() => {});
        throw error;
      }

      this.logger.log(`Worker for "${job.name}" is ready`);
      this.workers.set(job.name, worker);
    }

    await this.jobsSchedulerService.syncAll();
    this.logger.log('All job workers initialised and schedulers synced');
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(
      [...this.workers.values()].map(async (worker) => worker.close()),
    );
  }

  /**
   * Eagerly connect the shared IORedis instance and verify with PING.
   * Uses stderr so the output is visible even when Docker buffers stdout.
   */
  private async verifyRedisConnection(): Promise<void> {
    const { host, port } = this.redisConnection.options;
    process.stderr.write(
      `[JobsRuntime] onModuleInit — verifying Redis at ${host ?? '?'}:${port ?? '?'}\n`,
    );

    try {
      if (this.redisConnection.status === 'wait') {
        await Promise.race([
          this.redisConnection.connect(),
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new Error('Redis connect timed out (10 s)')),
              10_000,
            ),
          ),
        ]);
      }

      const pong = await this.redisConnection.ping();
      process.stderr.write(`[JobsRuntime] Redis connected (PING=${pong})\n`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(
        `[JobsRuntime] FATAL — cannot reach Redis: ${message}\n`,
      );
      throw error;
    }
  }

  /**
   * Build plain connection options from the shared IORedis instance.
   * Workers receive options (not an IORedis instance) so BullMQ creates
   * independent connections it fully owns and can clean up on close().
   */
  private buildWorkerConnectionOptions(): RedisOptions {
    const opts = this.redisConnection.options;

    return {
      ...(opts.host !== undefined ? { host: opts.host } : {}),
      ...(opts.port !== undefined ? { port: opts.port } : {}),
      ...(opts.password !== undefined ? { password: opts.password } : {}),
      ...(opts.username !== undefined ? { username: opts.username } : {}),
      ...(opts.db !== undefined ? { db: opts.db } : {}),
      ...(opts.tls !== undefined ? { tls: opts.tls } : {}),
      connectTimeout: opts.connectTimeout ?? 10_000,
      maxRetriesPerRequest: null,
    };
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
