import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowOperationStatus, WorkflowRunStatus } from '@facebook-automation/shared';
import { WorkflowOperationEntity } from './entities/workflow-operation.entity';
import { WorkflowRunEntity } from './entities/workflow-run.entity';
import type { CreateWorkflowOperationDto } from './dto/create-workflow-operation.dto';
import type { CreateWorkflowRunDto } from './dto/create-workflow-run.dto';
import type { UpdateWorkflowRunDto } from './dto/update-workflow-run.dto';

@Injectable()
export class WorkflowRunsRepository {
  constructor(
    @InjectRepository(WorkflowRunEntity)
    private readonly workflowRunRepository: Repository<WorkflowRunEntity>,
    @InjectRepository(WorkflowOperationEntity)
    private readonly workflowOperationRepository: Repository<WorkflowOperationEntity>,
  ) {}

  async findAll(): Promise<WorkflowRunEntity[]> {
    return this.workflowRunRepository.find({
      order: {
        startedAt: 'DESC',
      },
    });
  }

  async findById(id: number): Promise<WorkflowRunEntity | null> {
    return this.workflowRunRepository.findOne({ where: { id } });
  }

  async findByIdWithOperations(id: number): Promise<WorkflowRunEntity | null> {
    return this.workflowRunRepository.findOne({
      where: { id },
      relations: { operations: true },
      order: { operations: { startedAt: 'ASC' } },
    });
  }

  async findAllByStatus(status: WorkflowRunStatus): Promise<WorkflowRunEntity[]> {
    return this.workflowRunRepository.find({
      where: { status },
      order: { startedAt: 'DESC' },
    });
  }

  async findByRunId(runId: string): Promise<WorkflowRunEntity | null> {
    return this.workflowRunRepository.findOne({ where: { runId } });
  }

  async upsertRun(dto: CreateWorkflowRunDto): Promise<WorkflowRunEntity> {
    const existingRun = await this.findByRunId(dto.runId);
    const run = existingRun ?? this.workflowRunRepository.create();
    const now = new Date();

    run.runId = dto.runId;
    run.workflowName = dto.workflowName;
    run.status = dto.status;
    run.context = dto.context ?? run.context ?? null;
    run.cancelReason = dto.cancelReason ?? run.cancelReason ?? null;
    run.resumeToken = dto.resumeToken ?? run.resumeToken ?? null;
    run.startedAt = existingRun?.startedAt ?? now;

    if (
      dto.status === WorkflowRunStatus.COMPLETED ||
      dto.status === WorkflowRunStatus.PARTIAL_FAILURE ||
      dto.status === WorkflowRunStatus.FAILED
    ) {
      run.finishedAt = existingRun?.finishedAt ?? now;
    }

    if (dto.status === WorkflowRunStatus.CANCELLED) {
      run.cancelledAt = existingRun?.cancelledAt ?? now;
      run.finishedAt = existingRun?.finishedAt ?? now;
    }

    return this.workflowRunRepository.save(run);
  }

  async saveRun(run: WorkflowRunEntity): Promise<WorkflowRunEntity> {
    return this.workflowRunRepository.save(run);
  }

  async createOperation(
    workflowRunId: number,
    dto: CreateWorkflowOperationDto,
  ): Promise<WorkflowOperationEntity> {
    const now = new Date();
    const operation = this.workflowOperationRepository.create({
      workflowRunId,
      operation: dto.operation,
      status: dto.status,
      inputSnapshot: dto.inputSnapshot ?? null,
      outputSnapshot: dto.outputSnapshot ?? null,
      errorDetails: dto.errorDetails ?? null,
      costUsd: dto.costUsd ?? null,
      startedAt: now,
      finishedAt: this.isTerminalOperationStatus(dto.status) ? now : null,
    });

    return this.workflowOperationRepository.save(operation);
  }

  applyRunPatch(run: WorkflowRunEntity, dto: UpdateWorkflowRunDto): WorkflowRunEntity {
    if (dto.workflowName !== undefined) {
      run.workflowName = dto.workflowName;
    }

    if (dto.status !== undefined) {
      run.status = dto.status;
    }

    if (dto.context !== undefined) {
      run.context = dto.context;
    }

    if (dto.cancelReason !== undefined) {
      run.cancelReason = dto.cancelReason.trim() === '' ? null : dto.cancelReason;
    }

    if (dto.resumeToken !== undefined) {
      run.resumeToken = dto.resumeToken.trim() === '' ? null : dto.resumeToken;
    }

    return run;
  }

  private isTerminalOperationStatus(status: WorkflowOperationStatus): boolean {
    return (
      status === WorkflowOperationStatus.COMPLETED ||
      status === WorkflowOperationStatus.FAILED ||
      status === WorkflowOperationStatus.CANCELLED
    );
  }
}
