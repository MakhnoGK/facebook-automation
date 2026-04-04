import { Injectable } from '@nestjs/common';
import { WorkflowRunStatus } from '@facebook-automation/shared';
import { WorkflowRunsRepository } from './workflows.repository';
import type { WorkflowOperationEntity } from './entities/workflow-operation.entity';
import type { WorkflowRunEntity } from './entities/workflow-run.entity';
import type { CreateWorkflowOperationDto } from './dto/create-workflow-operation.dto';
import type { CreateWorkflowRunDto } from './dto/create-workflow-run.dto';
import type { UpdateWorkflowRunDto } from './dto/update-workflow-run.dto';
import { WorkflowRunNotFoundException } from './exceptions/workflow-run-not-found.exception';

@Injectable()
export class WorkflowsService {
  constructor(
    private readonly workflowRunsRepository: WorkflowRunsRepository,
  ) {}

  async listRuns(): Promise<WorkflowRunEntity[]> {
    return this.workflowRunsRepository.findAll();
  }

  async getRunById(id: number): Promise<WorkflowRunEntity | null> {
    return this.workflowRunsRepository.findById(id);
  }

  async createRun(dto: CreateWorkflowRunDto): Promise<WorkflowRunEntity> {
    return this.workflowRunsRepository.upsertRun(dto);
  }

  async updateRun(runId: string, dto: UpdateWorkflowRunDto): Promise<WorkflowRunEntity> {
    const run = await this.workflowRunsRepository.findByRunId(runId);

    if (!run) {
      throw new WorkflowRunNotFoundException(runId);
    }

    const shouldIgnoreCompletion =
      dto.status === WorkflowRunStatus.COMPLETED &&
      (run.status === WorkflowRunStatus.FAILED ||
        run.status === WorkflowRunStatus.CANCELLED);

    if (!shouldIgnoreCompletion) {
      this.workflowRunsRepository.applyRunPatch(run, dto);
    }

    if (!shouldIgnoreCompletion && dto.status && this.isTerminalRunStatus(dto.status)) {
      run.finishedAt = new Date();
    }

    if (!shouldIgnoreCompletion && dto.status === WorkflowRunStatus.CANCELLED) {
      run.cancelledAt = new Date();
    }

    return this.workflowRunsRepository.saveRun(run);
  }

  async createOperation(
    runId: string,
    dto: CreateWorkflowOperationDto,
  ): Promise<WorkflowOperationEntity> {
    const run = await this.workflowRunsRepository.findByRunId(runId);

    if (!run) {
      throw new WorkflowRunNotFoundException(runId);
    }

    return this.workflowRunsRepository.createOperation(run.id, dto);
  }

  private isTerminalRunStatus(status: WorkflowRunStatus): boolean {
    return (
      status === WorkflowRunStatus.COMPLETED ||
      status === WorkflowRunStatus.CANCELLED ||
      status === WorkflowRunStatus.FAILED
    );
  }
}
