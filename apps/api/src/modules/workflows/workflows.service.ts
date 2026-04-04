import { Injectable, NotImplementedException } from '@nestjs/common';
import { WorkflowRunsRepository } from './workflows.repository';
import type { WorkflowRunEntity } from './entities/workflow-run.entity';

@Injectable()
export class WorkflowsService {
  constructor(
    private readonly workflowRunsRepository: WorkflowRunsRepository,
  ) {}

  async listRuns(): Promise<WorkflowRunEntity[]> {
    void this.workflowRunsRepository;
    throw new NotImplementedException(
      'WorkflowsService.listRuns is not implemented yet.',
    );
  }

  async getRunById(id: number): Promise<WorkflowRunEntity | null> {
    void this.workflowRunsRepository;
    void id;
    throw new NotImplementedException(
      'WorkflowsService.getRunById is not implemented yet.',
    );
  }
}
