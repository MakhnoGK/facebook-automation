import { Injectable } from '@nestjs/common';
import type { AbstractJob } from '../contracts/abstract-job';
import type { JobRunStatus, RunJobOptions } from '../contracts/job-runner.interface';
import { JobRunEntity } from '../entities/job-run.entity';
import { JobsRepository } from '../jobs.repository';

const TERMINAL_STATUSES = new Set<JobRunStatus>([
  'completed',
  'failed',
  'cancelled',
  'timed_out',
]);

@Injectable()
export class JobRunStateService {
  constructor(private readonly jobsRepository: JobsRepository) {}

  async initializeRun(
    job: AbstractJob,
    options: RunJobOptions,
    timeoutMs: number,
  ): Promise<JobRunEntity> {
    const timeoutAt = new Date(Date.now() + timeoutMs);
    const run = await this.jobsRepository.createRun({
      jobName: job.name,
      triggerSource: options.triggerSource,
      ...(options.parentRunId === undefined
        ? {}
        : { parentRunId: options.parentRunId }),
      timeoutAt,
    });

    await this.jobsRepository.createPendingSteps(run.id, job.steps);

    return run;
  }

  async attachBullJobId(jobRunId: string, bullJobId: string): Promise<void> {
    await this.jobsRepository.setBullJobId(jobRunId, bullJobId);
  }

  async markRunning(jobRunId: string): Promise<JobRunEntity> {
    const run = await this.requireRun(jobRunId);

    if (TERMINAL_STATUSES.has(run.status as JobRunStatus)) {
      return run;
    }

    run.status = 'running';
    run.startedAt ??= new Date();

    return this.jobsRepository.saveRun(run);
  }

  async markCompleted(
    jobRunId: string,
    output: Record<string, unknown> | null,
  ): Promise<JobRunEntity> {
    const run = await this.requireRun(jobRunId);

    if (
      run.status === 'failed' ||
      run.status === 'cancelled' ||
      run.status === 'timed_out'
    ) {
      return run;
    }

    run.status = 'completed';
    run.output = output;
    run.error = null;
    run.finishedAt = new Date();
    run.startedAt ??= run.finishedAt;

    return this.jobsRepository.saveRun(run);
  }

  async markFailed(jobRunId: string, error: string): Promise<JobRunEntity> {
    const run = await this.requireRun(jobRunId);

    if (run.status === 'completed' || run.status === 'cancelled') {
      return run;
    }

    run.status = 'failed';
    run.error = error;
    run.finishedAt = new Date();
    run.startedAt ??= run.finishedAt;

    return this.jobsRepository.saveRun(run);
  }

  async markCancelled(
    jobRunId: string,
    reason: string,
  ): Promise<JobRunEntity> {
    const run = await this.requireRun(jobRunId);

    if (run.status === 'completed') {
      return run;
    }

    run.status = 'cancelled';
    run.error = reason;
    run.finishedAt = new Date();
    run.startedAt ??= run.finishedAt;

    return this.jobsRepository.saveRun(run);
  }

  async markTimedOut(
    jobRunId: string,
    error: string,
  ): Promise<JobRunEntity> {
    const run = await this.requireRun(jobRunId);

    if (run.status === 'completed' || run.status === 'cancelled') {
      return run;
    }

    run.status = 'timed_out';
    run.error = error;
    run.finishedAt = new Date();
    run.startedAt ??= run.finishedAt;

    return this.jobsRepository.saveRun(run);
  }

  async setOutput(
    jobRunId: string,
    output: Record<string, unknown> | null,
  ): Promise<JobRunEntity> {
    const run = await this.requireRun(jobRunId);
    run.output = output;
    return this.jobsRepository.saveRun(run);
  }

  async mergeOutput(
    jobRunId: string,
    output: Record<string, unknown>,
  ): Promise<JobRunEntity> {
    const run = await this.requireRun(jobRunId);
    run.output = {
      ...(run.output ?? {}),
      ...output,
    };
    return this.jobsRepository.saveRun(run);
  }

  async getOutput(jobRunId: string): Promise<Record<string, unknown> | null> {
    const run = await this.requireRun(jobRunId);
    return run.output;
  }

  async requireRun(jobRunId: string): Promise<JobRunEntity> {
    const run = await this.jobsRepository.findRunById(jobRunId);

    if (run === null) {
      throw new Error(`Run "${jobRunId}" was not found`);
    }

    return run;
  }
}
