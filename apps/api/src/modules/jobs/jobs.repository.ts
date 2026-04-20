import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, MoreThan, Repository } from 'typeorm';
import type { StepDefinition } from './contracts/step-definition';
import { JobConfigEntity } from './entities/job-config.entity';
import { JobRunEntity } from './entities/job-run.entity';
import { JobStepEntity } from './entities/job-step.entity';
import type { JobRunStatus, JobStepStatus, JobTriggerSource } from './contracts/job-runner.interface';
import { DEFAULT_JOB_CONFIGS } from './constants/production-job.constants';

export interface FindRunsFilters {
  status?: JobRunStatus;
  triggerSource?: JobTriggerSource;
  before?: Date;
  after?: Date;
  limit?: number;
}

export interface CreateJobRunInput {
  jobName: string;
  triggerSource: JobTriggerSource;
  parentRunId?: string;
  timeoutAt?: Date | null;
}

export interface UpdateJobConfigInput {
  enabled?: boolean;
  frozen?: boolean;
  cronExpression?: string | null;
  timeoutMs?: number | null;
}

@Injectable()
export class JobsRepository {
  constructor(
    @InjectRepository(JobConfigEntity)
    private readonly jobConfigRepository: Repository<JobConfigEntity>,
    @InjectRepository(JobRunEntity)
    private readonly jobRunRepository: Repository<JobRunEntity>,
    @InjectRepository(JobStepEntity)
    private readonly jobStepRepository: Repository<JobStepEntity>,
  ) {}

  async ensureConfigsExist(jobNames: string[]): Promise<void> {
    if (jobNames.length === 0) {
      return;
    }

    const existingConfigs = await this.jobConfigRepository.find({
      where: { name: In(jobNames) },
    });
    const existingNames = new Set(existingConfigs.map((config) => config.name));
    const missingConfigs = jobNames
      .filter((name) => !existingNames.has(name))
      .map((name) => this.jobConfigRepository.create({ name }));

    if (missingConfigs.length > 0) {
      await this.jobConfigRepository.save(missingConfigs);
    }

    await this.applyDefaultConfigs(jobNames);
  }

  private async applyDefaultConfigs(jobNames: string[]): Promise<void> {
    if (jobNames.length === 0) {
      return;
    }

    const configs = await this.jobConfigRepository.find({
      where: { name: In(jobNames) },
    });
    const updates = configs.filter((config) => {
      const defaults = DEFAULT_JOB_CONFIGS[config.name];

      if (defaults === undefined) {
        return false;
      }

      let changed = false;

      if (config.cronExpression === null && defaults.cronExpression !== null) {
        config.cronExpression = defaults.cronExpression;
        changed = true;
      }

      if (config.timeoutMs === null && defaults.timeoutMs !== null) {
        config.timeoutMs = defaults.timeoutMs;
        changed = true;
      }

      return changed;
    });

    if (updates.length > 0) {
      await this.jobConfigRepository.save(updates);
    }
  }

  async findConfig(name: string): Promise<JobConfigEntity | null> {
    return this.jobConfigRepository.findOne({ where: { name } });
  }

  async findConfigs(names?: string[]): Promise<JobConfigEntity[]> {
    if (names === undefined) {
      return this.jobConfigRepository.find({
        order: { name: 'ASC' },
      });
    }

    if (names.length === 0) {
      return [];
    }

    return this.jobConfigRepository.find({
      where: { name: In(names) },
      order: { name: 'ASC' },
    });
  }

  async saveConfig(config: JobConfigEntity): Promise<JobConfigEntity> {
    return this.jobConfigRepository.save(config);
  }

  async updateConfig(
    name: string,
    patch: UpdateJobConfigInput,
  ): Promise<JobConfigEntity> {
    const config =
      (await this.findConfig(name)) ?? this.jobConfigRepository.create({ name });

    if (patch.enabled !== undefined) {
      config.enabled = patch.enabled;
    }

    if (patch.frozen !== undefined) {
      config.frozen = patch.frozen;
    }

    if (patch.cronExpression !== undefined) {
      config.cronExpression = patch.cronExpression;
    }

    if (patch.timeoutMs !== undefined) {
      config.timeoutMs = patch.timeoutMs;
    }

    return this.jobConfigRepository.save(config);
  }

  async createRun(input: CreateJobRunInput): Promise<JobRunEntity> {
    const run = this.jobRunRepository.create({
      jobName: input.jobName,
      status: 'queued',
      triggerSource: input.triggerSource,
      parentRunId: input.parentRunId ?? null,
      timeoutAt: input.timeoutAt ?? null,
    });

    return this.jobRunRepository.save(run);
  }

  createStep(step: Partial<JobStepEntity>): JobStepEntity {
    return this.jobStepRepository.create(step);
  }

  async createPendingSteps(
    jobRunId: string,
    steps: StepDefinition[],
  ): Promise<JobStepEntity[]> {
    const stepEntities = steps
      .slice()
      .sort((left, right) => left.order - right.order)
      .map((step) =>
        this.jobStepRepository.create({
          jobRunId,
          stepName: step.name,
          stepOrder: step.order,
          status: 'pending',
        }),
      );

    return this.jobStepRepository.save(stepEntities);
  }

  async findRunById(jobRunId: string): Promise<JobRunEntity | null> {
    return this.jobRunRepository.findOne({ where: { id: jobRunId } });
  }

  async findRunByIdAndJobName(
    jobName: string,
    jobRunId: string,
  ): Promise<JobRunEntity | null> {
    return this.jobRunRepository.findOne({
      where: { id: jobRunId, jobName },
    });
  }

  async findRunWithSteps(
    jobName: string,
    jobRunId: string,
  ): Promise<JobRunEntity | null> {
    return this.jobRunRepository.findOne({
      where: { id: jobRunId, jobName },
      relations: { steps: true },
      order: { steps: { stepOrder: 'ASC' } },
    });
  }

  async findRunsByJobName(
    jobName: string,
    filtersOrStatus?: FindRunsFilters | JobRunStatus,
    limit = 20,
  ): Promise<JobRunEntity[]> {
    const filters: FindRunsFilters =
      typeof filtersOrStatus === 'string'
        ? { status: filtersOrStatus }
        : filtersOrStatus ?? {};

    const take = filters.limit ?? limit;
    const where: Record<string, unknown> = { jobName };

    if (filters.status !== undefined) {
      where.status = filters.status;
    }

    if (filters.triggerSource !== undefined) {
      where.triggerSource = filters.triggerSource;
    }

    if (filters.before !== undefined && filters.after !== undefined) {
      where.createdAt = MoreThan(filters.after);
      const qb = this.jobRunRepository
        .createQueryBuilder('run')
        .where('run.job_name = :jobName', { jobName })
        .andWhere('run.created_at > :after', { after: filters.after })
        .andWhere('run.created_at < :before', { before: filters.before });

      if (filters.status !== undefined) {
        qb.andWhere('run.status = :status', { status: filters.status });
      }

      if (filters.triggerSource !== undefined) {
        qb.andWhere('run.trigger_source = :triggerSource', {
          triggerSource: filters.triggerSource,
        });
      }

      return qb.orderBy('run.created_at', 'DESC').take(take).getMany();
    }

    if (filters.before !== undefined) {
      where.createdAt = LessThan(filters.before);
    } else if (filters.after !== undefined) {
      where.createdAt = MoreThan(filters.after);
    }

    return this.jobRunRepository.find({
      where,
      order: { createdAt: 'DESC' },
      take,
    });
  }

  async findChildRuns(parentRunId: string): Promise<JobRunEntity[]> {
    return this.jobRunRepository.find({
      where: { parentRunId },
      order: { createdAt: 'ASC' },
    });
  }

  async findLatestRun(jobName: string): Promise<JobRunEntity | null> {
    return this.jobRunRepository.findOne({
      where: { jobName },
      order: { createdAt: 'DESC' },
    });
  }

  async findActiveRun(jobName: string): Promise<JobRunEntity | null> {
    return this.jobRunRepository.findOne({
      where: [{ jobName, status: 'queued' }, { jobName, status: 'running' }],
      order: { createdAt: 'DESC' },
    });
  }

  async findChainedChildRun(
    parentRunId: string,
    jobName: string,
  ): Promise<JobRunEntity | null> {
    return this.jobRunRepository.findOne({
      where: { parentRunId, jobName },
      order: { createdAt: 'DESC' },
    });
  }

  async saveRun(run: JobRunEntity): Promise<JobRunEntity> {
    return this.jobRunRepository.save(run);
  }

  async setBullJobId(jobRunId: string, bullJobId: string): Promise<void> {
    await this.jobRunRepository.update({ id: jobRunId }, { bullJobId });
  }

  async findStepsByRunId(jobRunId: string): Promise<JobStepEntity[]> {
    return this.jobStepRepository.find({
      where: { jobRunId },
      order: { stepOrder: 'ASC' },
    });
  }

  async findStepByRunAndName(
    jobRunId: string,
    stepName: string,
  ): Promise<JobStepEntity | null> {
    return this.jobStepRepository.findOne({
      where: { jobRunId, stepName },
    });
  }

  async saveStep(step: JobStepEntity): Promise<JobStepEntity> {
    return this.jobStepRepository.save(step);
  }

  async updateStepStatus(
    step: JobStepEntity,
    status: JobStepStatus,
  ): Promise<JobStepEntity> {
    step.status = status;
    return this.jobStepRepository.save(step);
  }
}
