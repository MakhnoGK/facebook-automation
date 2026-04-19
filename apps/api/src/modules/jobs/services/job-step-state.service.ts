import { Injectable } from '@nestjs/common';
import type { StepCursor } from '../contracts/step-cursor';
import { JobStepEntity } from '../entities/job-step.entity';
import { JobsRepository } from '../jobs.repository';

@Injectable()
export class JobStepStateService {
  constructor(private readonly jobsRepository: JobsRepository) {}

  async markRunning(jobRunId: string, stepName: string): Promise<JobStepEntity> {
    const step = await this.requireStep(jobRunId, stepName);
    step.status = 'running';
    step.startedAt ??= new Date();
    step.error = null;

    return this.jobsRepository.saveStep(step);
  }

  async setItemsTotal(
    jobRunId: string,
    stepName: string,
    itemsTotal: number,
  ): Promise<JobStepEntity> {
    const step = await this.requireStep(jobRunId, stepName);
    step.itemsTotal = itemsTotal;
    return this.jobsRepository.saveStep(step);
  }

  async saveProgress(
    jobRunId: string,
    stepName: string,
    update: {
      cursor?: StepCursor | null;
      itemsDone?: number;
      itemsTotal?: number | null;
    },
  ): Promise<JobStepEntity> {
    const step = await this.requireStep(jobRunId, stepName);

    if (update.cursor !== undefined) {
      step.cursor = update.cursor as Record<string, unknown> | null;
    }

    if (update.itemsDone !== undefined) {
      step.itemsDone = update.itemsDone;
    }

    if (update.itemsTotal !== undefined) {
      step.itemsTotal = update.itemsTotal;
    }

    return this.jobsRepository.saveStep(step);
  }

  async markCompleted(
    jobRunId: string,
    stepName: string,
    cursor: StepCursor | null,
  ): Promise<JobStepEntity> {
    const step = await this.requireStep(jobRunId, stepName);
    step.status = 'completed';
    step.cursor = cursor as Record<string, unknown> | null;
    step.finishedAt = new Date();
    step.startedAt ??= step.finishedAt;
    step.error = null;

    return this.jobsRepository.saveStep(step);
  }

  async markFailed(
    jobRunId: string,
    stepName: string,
    error: string,
  ): Promise<JobStepEntity> {
    const step = await this.requireStep(jobRunId, stepName);
    step.status = 'failed';
    step.error = error;
    step.finishedAt = new Date();
    step.startedAt ??= step.finishedAt;

    return this.jobsRepository.saveStep(step);
  }

  async findStep(
    jobRunId: string,
    stepName: string,
  ): Promise<JobStepEntity | null> {
    return this.jobsRepository.findStepByRunAndName(jobRunId, stepName);
  }

  async listSteps(jobRunId: string): Promise<JobStepEntity[]> {
    return this.jobsRepository.findStepsByRunId(jobRunId);
  }

  private async requireStep(
    jobRunId: string,
    stepName: string,
  ): Promise<JobStepEntity> {
    const step = await this.jobsRepository.findStepByRunAndName(
      jobRunId,
      stepName,
    );

    if (step === null) {
      throw new Error(
        `Step "${stepName}" for run "${jobRunId}" was not found`,
      );
    }

    return step;
  }
}
