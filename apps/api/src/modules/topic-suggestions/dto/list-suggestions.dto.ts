import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { TopicSuggestionStatus } from '../entities/topic-suggestion.entity';

export type TopicSuggestionSortBy = 'createdAt' | 'expiresAt';
export type TopicSuggestionSortOrder = 'asc' | 'desc';

function parseStatusFilter(
  value: unknown,
): TopicSuggestionStatus[] | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const rawValues = Array.isArray(value)
    ? value
    : String(value)
        .split(',')
        .map((item) => item.trim());
  const statuses = rawValues.filter(
    (item): item is TopicSuggestionStatus =>
      typeof item === 'string' && item.length > 0,
  );

  return statuses.length > 0 ? statuses : undefined;
}

export class ListSuggestionsDto {
  @ApiPropertyOptional({
    description: 'Filter suggestions by category id',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Filter suggestions by one or more statuses',
    enum: TopicSuggestionStatus,
    isArray: true,
    example: [TopicSuggestionStatus.PENDING_APPROVAL, TopicSuggestionStatus.APPROVED],
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => parseStatusFilter(value))
  @IsEnum(TopicSuggestionStatus, { each: true })
  status?: TopicSuggestionStatus[];

  @ApiPropertyOptional({
    description: 'Case-insensitive search by Ukrainian title',
    example: 'космос',
  })
  @IsOptional()
  @IsString()
  search?: string;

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
  pageSize? = 20;

  @ApiPropertyOptional({
    description: 'Sort field',
    enum: ['createdAt', 'expiresAt'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'expiresAt'])
  sortBy: TopicSuggestionSortBy = 'createdAt';

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['asc', 'desc'],
    default: 'desc',
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder: TopicSuggestionSortOrder = 'desc';
}
