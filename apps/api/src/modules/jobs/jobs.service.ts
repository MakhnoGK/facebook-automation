import { ConflictException, Injectable } from '@nestjs/common';
import { JobRunEntity } from './entities/job-run.entity';
import { JobsRegistryService } from './jobs-registry.service';
import { JobsRepository } from './jobs.repository';
import { QueueRegistryService } from '../queue/queue-registry.service';
import type { JobSummary } from './types/job-summary';
import type { ListJobRunsDto } from './dto/list-job-runs.dto';
import type { AdminJobSummaryDto } from './dto/admin-job-summary.dto';
import type {
  AdminJobRunDetailDto,
  AdminJobRunListItemDto,
} from './dto/admin-job-run.dto';
import {
  toAdminJobRunDetail,
  toAdminJobRunListItem,
  toAdminJobSummary,
} from './views/admin-job.mapper';
import { JobDefinitionNotFoundException } from './errors/job-definition-not-found.exception';
import { JobRunNotFoundException } from './errors/job-run-not-found.exception';
import { JobCancellationService } from './services/job-cancellation.service';
import { JobRunnerService } from './services/job-runner.service';
import { JobRunStateService } from './services/job-run-state.service';
import { JobsSchedulerService } from './services/jobs-scheduler.service';

@Injectable()
export class JobsService {
  constructor(
    private readonly jobsRegistryService: JobsRegistryService,
    private readonly jobsRepository: JobsRepository,
    private readonly jobRunnerService: JobRunnerService,
    private readonly jobRunStateService: JobRunStateService,
    private readonly jobCancellationService: JobCancellationService,
    private readonly jobsSchedulerService: JobsSchedulerService,
    private readonly queueRegistryService: QueueRegistryService,
  ) {}

  async listJobs(): Promise<AdminJobSummaryDto[]> {
    const jobs = this.jobsRegistryService.getAll().sort((left, right) =>
      left.name.localeCompare(right.name),
    );

    await this.jobsRepository.ensureConfigsExist(jobs.map((job) => job.name));

    const summaries = await Promise.all(
      jobs.map(async (job) => this.buildJobSummary(job.name)),
    );

    return summaries.map(toAdminJobSummary);
  }

  async getJob(name: string): Promise<AdminJobSummaryDto> {
    this.requireJob(name);
    await this.jobsRepository.ensureConfigsExist([name]);
    const summary = await this.buildJobSummary(name);
    return toAdminJobSummary(summary);
  }

  async listRuns(
    name: string,
    query: ListJobRunsDto,
  ): Promise<AdminJobRunListItemDto[]> {
    this.requireJob(name);

    const runs = await this.jobsRepository.findRunsByJobName(name, {
      ...(query.status === undefined ? {} : { status: query.status }),
      ...(query.triggerSource === undefined
        ? {}
        : { triggerSource: query.triggerSource }),
      ...(query.before === undefined ? {} : { before: new Date(query.before) }),
      ...(query.after === undefined ? {} : { after: new Date(query.after) }),
      limit: query.limit ?? 20,
    });

    return runs.map(toAdminJobRunListItem);
  }

  async getRunDetails(
    name: string,
    jobRunId: string,
  ): Promise<AdminJobRunDetailDto> {
    this.requireJob(name);

    const run = await this.jobsRepository.findRunWithSteps(name, jobRunId);

    if (run === null) {
      throw new JobRunNotFoundException(name, jobRunId);
    }

    const [parentRun, childRuns] = await Promise.all([
      run.parentRunId === null
        ? Promise.resolve(null)
        : this.jobsRepository.findRunById(run.parentRunId),
      this.jobsRepository.findChildRuns(jobRunId),
    ]);

    return toAdminJobRunDetail({
      run,
      steps: run.steps ?? [],
      parentRun,
      childRuns,
    });
  }

  async runNow(
    name: string,
    payload?: Record<string, unknown>,
  ): Promise<{ jobRunId: string }> {
    const job = this.requireJob(name);
    const jobRunId = await this.jobRunnerService.run(job, {
      triggerSource: 'manual',
      ...(payload === undefined ? {} : { payload }),
    });

    return { jobRunId };
  }

  async freeze(name: string): Promise<AdminJobSummaryDto> {
    this.requireJob(name);
    await this.jobsRepository.updateConfig(name, { frozen: true });
    await this.jobsSchedulerService.syncJobByName(name);

    return this.getJob(name);
  }

  async unfreeze(name: string): Promise<AdminJobSummaryDto> {
    this.requireJob(name);
    await this.jobsRepository.updateConfig(name, { frozen: false });
    await this.jobsSchedulerService.syncJobByName(name);

    return this.getJob(name);
  }

  async cancelRun(
    name: string,
    jobRunId: string,
    reason: string,
  ): Promise<AdminJobRunDetailDto> {
    this.requireJob(name);
    const run = await this.jobsRepository.findRunByIdAndJobName(name, jobRunId);

    if (run === null) {
      throw new JobRunNotFoundException(name, jobRunId);
    }

    if (run.status !== 'queued' && run.status !== 'running') {
      throw new ConflictException(
        `Run "${jobRunId}" is not cancellable from status "${run.status}"`,
      );
    }

    await this.jobCancellationService.requestCancellation(jobRunId, reason);

    if (run.bullJobId !== null) {
      const queue = this.queueRegistryService.getQueue(name);
      const bullJob = await queue.getJob(run.bullJobId);

      if (bullJob !== undefined) {
        const state = await bullJob.getState();

        if (state !== 'active') {
          await bullJob.remove();
        }
      }
    }

    await this.jobRunStateService.markCancelled(jobRunId, reason);

    return this.getRunDetails(name, jobRunId);
  }

  private async buildJobSummary(name: string): Promise<JobSummary> {
    const [config, lastRun, activeRun, nextRunAt] = await Promise.all([
      this.jobsRepository.findConfig(name),
      this.jobsRepository.findLatestRun(name),
      this.jobsRepository.findActiveRun(name),
      this.jobsSchedulerService.getNextRunAt(name),
    ]);

    return {
      name,
      enabled: config?.enabled ?? true,
      frozen: config?.frozen ?? false,
      cronExpression: config?.cronExpression ?? null,
      timeoutMs: config?.timeoutMs ?? null,
      nextRunAt,
      lastRun,
      runningRunId: activeRun?.status === 'running' ? activeRun.id : null,
    };
  }

  private requireJob(name: string) {
    const job = this.jobsRegistryService.findByName(name);

    if (job === null) {
      throw new JobDefinitionNotFoundException(name);
    }

    return job;
  }
}

export type { JobRunEntity };
