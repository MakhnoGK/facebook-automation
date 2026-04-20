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
  ApiTags,
} from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { CancelJobRunDto } from './dto/cancel-job-run.dto';
import { ListJobRunsDto } from './dto/list-job-runs.dto';
import { RunJobDto } from './dto/run-job.dto';
import type { AdminJobSummaryDto } from './dto/admin-job-summary.dto';
import type {
  AdminJobRunDetailDto,
  AdminJobRunListItemDto,
} from './dto/admin-job-run.dto';
import { JobsService } from './jobs.service';

@ApiTags('jobs')
@ApiBearerAuth()
@UseGuards(ApiKeyGuard)
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  @ApiOperation({ summary: 'List registered jobs with runtime state' })
  async listJobs(): Promise<AdminJobSummaryDto[]> {
    return this.jobsService.listJobs();
  }

  @Get(':name')
  @ApiOperation({ summary: 'Get one job with runtime state' })
  async getJob(@Param('name') name: string): Promise<AdminJobSummaryDto> {
    return this.jobsService.getJob(name);
  }

  @Get(':name/runs')
  @ApiOperation({ summary: 'List runs for a job' })
  async listRuns(
    @Param('name') name: string,
    @Query() query: ListJobRunsDto,
  ): Promise<AdminJobRunListItemDto[]> {
    return this.jobsService.listRuns(name, query);
  }

  @Get(':name/runs/:id')
  @ApiOperation({ summary: 'Get one run with step details' })
  async getRunDetails(
    @Param('name') name: string,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<AdminJobRunDetailDto> {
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
  async freeze(@Param('name') name: string): Promise<AdminJobSummaryDto> {
    return this.jobsService.freeze(name);
  }

  @Post(':name/unfreeze')
  @ApiOperation({ summary: 'Unfreeze repeatable scheduling for a job' })
  async unfreeze(@Param('name') name: string): Promise<AdminJobSummaryDto> {
    return this.jobsService.unfreeze(name);
  }

  @Post(':name/runs/:id/cancel')
  @ApiOperation({ summary: 'Cancel a queued or running job run' })
  async cancelRun(
    @Param('name') name: string,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CancelJobRunDto,
  ): Promise<AdminJobRunDetailDto> {
    return this.jobsService.cancelRun(name, id, dto.reason);
  }
}
