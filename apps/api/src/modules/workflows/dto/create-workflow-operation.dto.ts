import {
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { WorkflowOperationStatus } from '@facebook-automation/shared';
import type { JsonObject } from '../../../database/types/json.types';

export class CreateWorkflowOperationDto {
  @IsString()
  @MaxLength(255)
  operation!: string;

  @IsEnum(WorkflowOperationStatus)
  status!: WorkflowOperationStatus;

  @IsOptional()
  @IsObject()
  inputSnapshot?: JsonObject;

  @IsOptional()
  @IsObject()
  outputSnapshot?: JsonObject;

  @IsOptional()
  @IsObject()
  errorDetails?: JsonObject;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  costUsd?: number;
}
