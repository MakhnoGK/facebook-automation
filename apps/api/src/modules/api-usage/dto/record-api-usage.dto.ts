import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ApiProvider,
  ApiUsageOperation,
} from '../entities/api-usage.entity';

export class RecordApiUsageDto {
  @IsEnum(ApiProvider)
  provider!: ApiProvider;

  @IsString()
  @MaxLength(255)
  model!: string;

  @IsEnum(ApiUsageOperation)
  operation!: ApiUsageOperation;

  @IsOptional()
  @IsInt()
  @Min(0)
  inputTokens?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  outputTokens?: number;

  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  costUsd!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  postId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  workflowRunId?: string;
}
