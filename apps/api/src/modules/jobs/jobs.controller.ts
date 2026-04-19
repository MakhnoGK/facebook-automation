import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import type { JobSummary } from './types/job-summary';
import { CancelJobRunDto } from './dto/cancel-job-run.dto';
import { ListJobRunsDto } from './dto/list-job-runs.dto';
import { RunJobDto } from './dto/run-job.dto';
import { JobRunEntity } from './entities/job-run.entity';
import { JobsService } from './jobs.service';

@ApiTags('jobs')
@ApiBearerAuth()
@UseGuards(ApiKeyGuard)
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  @ApiOperation({ summary: 'List registered jobs with runtime state' })
  async listJobs(): Promise<JobSummary[]> {
    return this.jobsService.listJobs();
  }

  @Get(':name')
  @ApiOperation({ summary: 'Get one job with runtime state' })
  async getJob(@Param('name') name: string): Promise<JobSummary> {
    return this.jobsService.getJob(name);
  }

  @Get(':name/runs')
  @ApiOperation({ summary: 'List runs for a job' })
  async listRuns(
    @Param('name') name: string,
    @Query() query: ListJobRunsDto,
  ): Promise<JobRunEntity[]> {
    return this.jobsService.listRuns(name, query);
  }

  @Get(':name/runs/:id')
  @ApiOperation({ summary: 'Get one run with step details' })
  @ApiResponse({
    status: 200,
    type: JobRunEntity,
  })
  async getRunDetails(
    @Param('name') name: string,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<JobRunEntity> {
    return this.jobsService.getRunDetails(name, id);
  }

  @Post(':name/run')
  @ApiOperation({ summary: 'Run a job manually' })
  async runNow(
    @Param('name') name: string,
    @Body() dto: RunJobDto,
  ): Promise<{ jobRunId: string }> {
    return this.jobsService.runNow(name, dto.payload);
  }

  @Post(':name/freeze')
  @ApiOperation({ summary: 'Freeze repeatable scheduling for a job' })
  async freeze(@Param('name') name: string): Promise<JobSummary> {
    return this.jobsService.freeze(name);
  }

  @Post(':name/unfreeze')
  @ApiOperation({ summary: 'Unfreeze repeatable scheduling for a job' })
  async unfreeze(@Param('name') name: string): Promise<JobSummary> {
    return this.jobsService.unfreeze(name);
  }

  @Post(':name/runs/:id/cancel')
  @ApiOperation({ summary: 'Cancel a queued or running job run' })
  async cancelRun(
    @Param('name') name: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CancelJobRunDto,
  ): Promise<JobRunEntity> {
    return this.jobsService.cancelRun(name, id, dto.reason);
  }
}
