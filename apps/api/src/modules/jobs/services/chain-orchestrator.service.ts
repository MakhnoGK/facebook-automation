import { Inject, Injectable, Logger } from '@nestjs/common';
import { NotificationLevel } from '@facebook-automation/shared';
import type IORedis from 'ioredis';
import { JOB_CHAIN_DEDUP_TTL_SECONDS } from '../constants/job-queue.constants';
import type { AbstractJob } from '../contracts/abstract-job';
import { JobsRegistryService } from '../jobs-registry.service';
import { JobsRepository } from '../jobs.repository';
import { REDIS_CONNECTION_TOKEN } from '../../queue/queue.constants';
import { NotificationsService } from '../../notifications/notifications.service';
import { JobOutputService } from './job-output.service';
import { JobRunnerService } from './job-runner.service';

@Injectable()
export class ChainOrchestratorService {
  private readonly logger = new Logger(ChainOrchestratorService.name);

  constructor(
    private readonly jobsRegistryService: JobsRegistryService,
    private readonly jobsRepository: JobsRepository,
    private readonly jobRunnerService: JobRunnerService,
    private readonly jobOutputService: JobOutputService,
    private readonly notificationsService: NotificationsService,
    @Inject(REDIS_CONNECTION_TOKEN)
    private readonly redisConnection: IORedis,
  ) {}

  async dispatchOnSuccess(
    job: AbstractJob,
    parentRunId: string,
  ): Promise<void> {
    const childNames = normalizeChildNames(job.onSuccess);

    if (childNames.length === 0) {
      return;
    }

    const output = await this.jobOutputService.getOutput(parentRunId);

    for (const childName of childNames) {
      const dedupKey = `job:chain:${parentRunId}:${childName}`;
      const reserved = await this.redisConnection.set(
        dedupKey,
        '1',
        'EX',
        JOB_CHAIN_DEDUP_TTL_SECONDS,
        'NX',
      );

      if (reserved !== 'OK') {
        continue;
      }

      try {
        const existingRun = await this.jobsRepository.findChainedChildRun(
          parentRunId,
          childName,
        );

        if (existingRun !== null) {
          continue;
        }

        const childJob = this.jobsRegistryService.findByName(childName);

        if (childJob === null) {
          throw new Error(`Child job "${childName}" is not registered`);
        }

        await this.jobRunnerService.run(childJob, {
          triggerSource: 'chain',
          parentRunId,
          ...(output === null ? {} : { payload: output }),
        });
      } catch (error) {
        await this.redisConnection.del(dedupKey);

        const message =
          error instanceof Error ? error.message : String(error);
        this.logger.error(
          `Failed to dispatch chained job "${childName}" from "${job.name}"`,
          message,
        );
        await this.notificationsService.notify({
          eventKey: 'job.chain_dispatch_failed',
          level: NotificationLevel.ERROR,
          message: `Failed to dispatch chained job "${childName}"`,
          lines: [
            `parentJob: ${job.name}`,
            `parentRunId: ${parentRunId}`,
            `error: ${message}`,
          ],
          dedupKey: `job.chain_dispatch_failed:${parentRunId}:${childName}`,
        });
      }
    }
  }
}

const normalizeChildNames = (
  value: string | string[] | undefined,
): string[] => {
  if (value === undefined) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
};
