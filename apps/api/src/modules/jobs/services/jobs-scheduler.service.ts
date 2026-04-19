import { Injectable, Logger } from '@nestjs/common';
import { JOB_TRIGGER_DISPATCH_NAME } from '../constants/job-queue.constants';
import type { AbstractJob } from '../contracts/abstract-job';
import { JobsRegistryService } from '../jobs-registry.service';
import { JobsRepository } from '../jobs.repository';
import { QueueRegistryService } from '../../queue/queue-registry.service';
import type { JobQueuePayload } from '../types/job-queue-payload';

@Injectable()
export class JobsSchedulerService {
  private readonly logger = new Logger(JobsSchedulerService.name);

  constructor(
    private readonly jobsRegistryService: JobsRegistryService,
    private readonly jobsRepository: JobsRepository,
    private readonly queueRegistryService: QueueRegistryService,
  ) {}

  async syncAll(): Promise<void> {
    const jobs = this.jobsRegistryService.getAll();
    await this.jobsRepository.ensureConfigsExist(jobs.map((job) => job.name));

    for (const job of jobs) {
      await this.syncJob(job);
    }
  }

  async syncJobByName(jobName: string): Promise<void> {
    const job = this.jobsRegistryService.findByName(jobName);

    if (job === null) {
      return;
    }

    await this.syncJob(job);
  }

  async getNextRunAt(jobName: string): Promise<Date | null> {
    const queue = this.queueRegistryService.getQueue(jobName);
    const scheduler = await queue.getJobScheduler(jobName);

    if (scheduler?.next === undefined) {
      return null;
    }

    return new Date(scheduler.next);
  }

  private async syncJob(job: AbstractJob): Promise<void> {
    const queue = this.queueRegistryService.getQueue(job.name);
    const config = await this.jobsRepository.findConfig(job.name);
    const cronExpression = config?.cronExpression?.trim() ?? '';
    const shouldSchedule =
      (config?.enabled ?? true) &&
      !(config?.frozen ?? false) &&
      cronExpression !== '';

    if (shouldSchedule) {
      await queue.upsertJobScheduler(
        job.name,
        {
          pattern: cronExpression,
        },
        {
          name: JOB_TRIGGER_DISPATCH_NAME,
          data: {
            jobName: job.name,
            triggerSource: 'cron',
          } satisfies JobQueuePayload,
          opts: {
            removeOnComplete: {
              count: 100,
            },
            removeOnFail: {
              count: 100,
            },
          },
        },
      );

      return;
    }

    const removed = await queue.removeJobScheduler(job.name);

    if (removed) {
      this.logger.log(`Removed scheduler for job "${job.name}"`);
    }
  }
}
