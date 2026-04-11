import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { WorkflowRunStatus } from '@facebook-automation/shared';

export class ListWorkflowRunsDto {
  @ApiPropertyOptional({
    description: 'Filter workflow runs by status',
    enum: WorkflowRunStatus,
  })
  @IsOptional()
  @IsEnum(WorkflowRunStatus)
  status?: WorkflowRunStatus;
}
