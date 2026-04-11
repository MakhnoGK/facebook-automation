import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PostStatus } from '@facebook-automation/shared';
import { PostSourceName } from '../entities/post.entity';

export const POST_ORDER_FIELDS = [
  'createdAt',
  'scorerScore',
  'scheduledAt',
] as const;
export const POST_ORDER_DIRECTIONS = ['ASC', 'DESC'] as const;

const transformBooleanQuery = ({
  value,
}: {
  value: unknown;
}): unknown => {
  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  return value;
};

export class PostFiltersDto {
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @IsOptional()
  @IsEnum(PostSourceName)
  sourceName?: PostSourceName;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  recommendation?: string;

  @IsOptional()
  @Transform(transformBooleanQuery)
  @IsBoolean()
  suggestedForGroups?: boolean;

  @IsOptional()
  @Transform(transformBooleanQuery)
  @IsBoolean()
  includeCounts?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 20;

  @IsOptional()
  @IsIn(POST_ORDER_FIELDS)
  orderBy?: (typeof POST_ORDER_FIELDS)[number] = 'createdAt';

  @IsOptional()
  @IsIn(POST_ORDER_DIRECTIONS)
  order?: (typeof POST_ORDER_DIRECTIONS)[number] = 'DESC';
}
