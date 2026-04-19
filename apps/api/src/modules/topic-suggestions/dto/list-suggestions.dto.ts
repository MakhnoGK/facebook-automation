import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { TopicSuggestionStatus } from '../entities/topic-suggestion.entity';

export class ListSuggestionsDto {
  @ApiPropertyOptional({
    description: 'Filter suggestions by category id',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Filter suggestions by status',
    enum: TopicSuggestionStatus,
  })
  @IsOptional()
  @IsEnum(TopicSuggestionStatus)
  status?: TopicSuggestionStatus;

  @ApiPropertyOptional({
    description: 'Page number starting from 1',
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page? = 1;

  @ApiPropertyOptional({
    description: 'Page size',
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit? = 20;
}
