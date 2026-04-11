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
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { WorkflowsService } from './workflows.service';
import { WorkflowRunEntity } from './entities/workflow-run.entity';
import { CancelWorkflowRunDto } from './dto/cancel-workflow-run.dto';
import { CreateWorkflowOperationDto } from './dto/create-workflow-operation.dto';
import { CreateWorkflowRunDto } from './dto/create-workflow-run.dto';
import { ListWorkflowRunsDto } from './dto/list-workflow-runs.dto';
import { UpdateWorkflowRunDto } from './dto/update-workflow-run.dto';

@ApiTags('workflows')
@ApiBearerAuth()
@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowsService: WorkflowsService) {}

  @Get()
  @ApiOperation({ summary: 'List workflow runs, optionally filtered by status' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Workflow runs returned successfully',
    type: WorkflowRunEntity,
    isArray: true,
  })
  async listRuns(
    @Query() query: ListWorkflowRunsDto,
  ): Promise<WorkflowRunEntity[]> {
    return this.workflowsService.listRunsByStatus(query.status);
  }

  @Get(':id')
  async getRunById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<WorkflowRunEntity | null> {
    return this.workflowsService.getRunById(id);
  }

  @Get(':id/details')
  @ApiOperation({ summary: 'Get a workflow run with its operations' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Workflow run with operations returned successfully',
    type: WorkflowRunEntity,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Workflow run was not found',
  })
  async getRunDetails(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<WorkflowRunEntity> {
    return this.workflowsService.getRunWithOperations(id);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a running or paused workflow run' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Workflow run cancelled successfully',
    type: WorkflowRunEntity,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Workflow run is not in a cancellable status',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Workflow run was not found',
  })
  async cancelRun(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelWorkflowRunDto,
  ): Promise<WorkflowRunEntity> {
    return this.workflowsService.cancelRun(id, dto.reason);
  }

  @Post(':id/resume')
  @ApiOperation({ summary: 'Resume a paused workflow run' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resume token returned successfully',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Workflow run is not in a resumable status',
  })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'Workflow run has no resume token',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Workflow run was not found',
  })
  async resumeRun(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ resumeToken: string }> {
    return this.workflowsService.resumeRun(id);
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
