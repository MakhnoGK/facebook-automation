import { IsDateString, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import type { JobRunStatus, JobTriggerSource } from '../contracts/job-runner.interface';

const JOB_RUN_STATUSES: JobRunStatus[] = [
  'queued',
  'running',
  'completed',
  'failed',
  'cancelled',
  'timed_out',
];

const JOB_TRIGGER_SOURCES: JobTriggerSource[] = ['cron', 'manual', 'chain', 'http'];

export class ListJobRunsDto {
  @IsOptional()
  @IsIn(JOB_RUN_STATUSES)
  status?: JobRunStatus;

  @IsOptional()
  @IsIn(JOB_TRIGGER_SOURCES)
  triggerSource?: JobTriggerSource;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsDateString()
  before?: string;

  @IsOptional()
  @IsDateString()
  after?: string;
}
