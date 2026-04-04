import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import type { WorkflowOperationEntity } from './entities/workflow-operation.entity';
import { WorkflowsService } from './workflows.service';
import type { WorkflowRunEntity } from './entities/workflow-run.entity';
import { CreateWorkflowOperationDto } from './dto/create-workflow-operation.dto';
import { CreateWorkflowRunDto } from './dto/create-workflow-run.dto';
import { UpdateWorkflowRunDto } from './dto/update-workflow-run.dto';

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

  @Post('runs')
  @UseGuards(ApiKeyGuard)
  @HttpCode(HttpStatus.CREATED)
  async createRun(
    @Body() dto: CreateWorkflowRunDto,
  ): Promise<{ id: number; runId: string }> {
    const run = await this.workflowsService.createRun(dto);

    return { id: run.id, runId: run.runId };
  }

  @Patch('runs/:runId')
  @UseGuards(ApiKeyGuard)
  async updateRun(
    @Param('runId') runId: string,
    @Body() dto: UpdateWorkflowRunDto,
  ): Promise<WorkflowRunEntity> {
    return this.workflowsService.updateRun(runId, dto);
  }

  @Post('runs/:runId/operations')
  @UseGuards(ApiKeyGuard)
  @HttpCode(HttpStatus.CREATED)
  async createOperation(
    @Param('runId') runId: string,
    @Body() dto: CreateWorkflowOperationDto,
  ): Promise<{ id: number }> {
    const operation = await this.workflowsService.createOperation(runId, dto);

    return { id: operation.id };
  }
}
