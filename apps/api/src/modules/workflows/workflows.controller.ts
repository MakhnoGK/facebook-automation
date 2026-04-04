import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { WorkflowsService } from './workflows.service';
import type { WorkflowRunEntity } from './entities/workflow-run.entity';

@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowsService: WorkflowsService) {}

  @Get()
  async listRuns(): Promise<WorkflowRunEntity[]> {
    return this.workflowsService.listRuns();
  }

  @Get(':id')
  async getRunById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<WorkflowRunEntity | null> {
    return this.workflowsService.getRunById(id);
  }
}
