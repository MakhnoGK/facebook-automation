import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { PostStatus } from '@facebook-automation/shared';

export const POST_ORDER_FIELDS = ['createdAt', 'publishedAt', 'updatedAt'] as const;
export const POST_ORDER_DIRECTIONS = ['asc', 'desc'] as const;

export class PostFiltersDto {
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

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
  order?: (typeof POST_ORDER_DIRECTIONS)[number] = 'asc';
}
