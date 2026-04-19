import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import type { JobRunStatus } from '../contracts/job-runner.interface';

const JOB_RUN_STATUSES: JobRunStatus[] = [
  'queued',
  'running',
  'completed',
  'failed',
  'cancelled',
  'timed_out',
];

export class ListJobRunsDto {
  @IsOptional()
  @IsIn(JOB_RUN_STATUSES)
  status?: JobRunStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
