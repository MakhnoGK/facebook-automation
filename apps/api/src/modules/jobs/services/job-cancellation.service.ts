import { Inject, Injectable } from '@nestjs/common';
import type IORedis from 'ioredis';
import { JOB_CANCEL_TTL_SECONDS } from '../constants/job-queue.constants';
import { JobCancelledError } from '../errors/job-cancelled.error';
import { REDIS_CONNECTION_TOKEN } from '../../queue/queue.constants';

@Injectable()
export class JobCancellationService {
  private readonly activeControllers = new Map<string, AbortController>();

  constructor(
    @Inject(REDIS_CONNECTION_TOKEN)
    private readonly redisConnection: IORedis,
  ) {}

  async requestCancellation(
    jobRunId: string,
    reason: string,
  ): Promise<void> {
    await this.redisConnection.set(
      this.buildCancelKey(jobRunId),
      reason,
      'EX',
      JOB_CANCEL_TTL_SECONDS,
    );

    this.activeControllers.get(jobRunId)?.abort(new JobCancelledError(reason));
  }

  async throwIfCancellationRequested(jobRunId: string): Promise<void> {
    const reason = await this.redisConnection.get(this.buildCancelKey(jobRunId));

    if (reason !== null) {
      throw new JobCancelledError(reason);
    }
  }

  async clearCancellation(jobRunId: string): Promise<void> {
    await this.redisConnection.del(this.buildCancelKey(jobRunId));
  }

  registerController(jobRunId: string, controller: AbortController): void {
    this.activeControllers.set(jobRunId, controller);
  }

  unregisterController(jobRunId: string): void {
    this.activeControllers.delete(jobRunId);
  }

  private buildCancelKey(jobRunId: string): string {
    return `job:cancel:${jobRunId}`;
  }
}
