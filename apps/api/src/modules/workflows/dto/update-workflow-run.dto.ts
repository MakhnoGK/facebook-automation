import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { WorkflowRunStatus } from '@facebook-automation/shared';
import type { JsonObject } from '../../../database/types/json.types';

export class UpdateWorkflowRunDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  workflowName?: string;

  @IsOptional()
  @IsEnum(WorkflowRunStatus)
  status?: WorkflowRunStatus;

  @IsOptional()
  @IsObject()
  context?: JsonObject;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  cancelReason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  resumeToken?: string;
}
