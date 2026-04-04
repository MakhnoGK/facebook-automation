import { Injectable, NotImplementedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowRunEntity } from './entities/workflow-run.entity';

@Injectable()
export class WorkflowRunsRepository {
  constructor(
    @InjectRepository(WorkflowRunEntity)
    private readonly workflowRunRepository: Repository<WorkflowRunEntity>,
  ) {}

  async findAll(): Promise<WorkflowRunEntity[]> {
    void this.workflowRunRepository;
    throw new NotImplementedException(
      'WorkflowRunsRepository.findAll is not implemented yet.',
    );
  }

  async findById(id: number): Promise<WorkflowRunEntity | null> {
    void this.workflowRunRepository;
    void id;
    throw new NotImplementedException(
      'WorkflowRunsRepository.findById is not implemented yet.',
    );
  }
}
