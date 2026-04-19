import { Inject, Injectable } from '@nestjs/common';
import type IORedis from 'ioredis';
import type { StepCursor } from '../contracts/step-cursor';
import type { StepDefinition } from '../contracts/step-definition';
import {
  JOB_CURSOR_TTL_SECONDS,
} from '../constants/job-queue.constants';
import { JobStepStateService } from './job-step-state.service';
import { selectFreshestCursor } from '../utils/select-freshest-cursor';
import { REDIS_CONNECTION_TOKEN } from '../../queue/queue.constants';

@Injectable()
export class ResumeManagerService {
  constructor(
    private readonly jobStepStateService: JobStepStateService,
    @Inject(REDIS_CONNECTION_TOKEN)
    private readonly redisConnection: IORedis,
  ) {}

  async loadCursor(
    jobRunId: string,
    step: StepDefinition,
  ): Promise<StepCursor | null> {
    if (!step.resumeable) {
      return null;
    }

    const [stepState, redisCursor] = await Promise.all([
      this.jobStepStateService.findStep(jobRunId, step.name),
      this.loadRedisCursor(jobRunId, step.name),
    ]);
    const postgresCursor = isStepCursor(stepState?.cursor)
      ? stepState.cursor
      : null;

    return selectFreshestCursor(postgresCursor, redisCursor);
  }

  async saveProgress(
    jobRunId: string,
    stepName: string,
    update: {
      cursor?: StepCursor | null;
      itemsDone?: number;
      itemsTotal?: number | null;
    },
  ): Promise<void> {
    if (update.cursor !== undefined) {
      await this.redisConnection.set(
        this.buildCursorKey(jobRunId, stepName),
        JSON.stringify(update.cursor),
        'EX',
        JOB_CURSOR_TTL_SECONDS,
      );
    }

    await this.jobStepStateService.saveProgress(jobRunId, stepName, update);
  }

  async completeStep(
    jobRunId: string,
    stepName: string,
    cursor: StepCursor | null,
  ): Promise<void> {
    await this.jobStepStateService.markCompleted(jobRunId, stepName, cursor);
    await this.clearEphemeralCursor(jobRunId, stepName);
  }

  async clearEphemeralCursor(
    jobRunId: string,
    stepName: string,
  ): Promise<void> {
    await this.redisConnection.del(this.buildCursorKey(jobRunId, stepName));
  }

  private async loadRedisCursor(
    jobRunId: string,
    stepName: string,
  ): Promise<StepCursor | null> {
    const value = await this.redisConnection.get(
      this.buildCursorKey(jobRunId, stepName),
    );

    if (value === null) {
      return null;
    }

    try {
      const parsed: unknown = JSON.parse(value);
      return isStepCursor(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  private buildCursorKey(jobRunId: string, stepName: string): string {
    return `cursor:${jobRunId}:${stepName}`;
  }
}

const isStepCursor = (value: unknown): value is StepCursor => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Partial<StepCursor>;

  return typeof candidate.lastProcessedIndex === 'number';
};
