import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class RunReviewDto {
  @ApiProperty({
    description: 'Topic category id to review',
    format: 'uuid',
  })
  @IsUUID()
  categoryId!: string;

  @ApiPropertyOptional({
    description: 'Optional workflow run id associated with this review request',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  workflowRunId?: number;
}
