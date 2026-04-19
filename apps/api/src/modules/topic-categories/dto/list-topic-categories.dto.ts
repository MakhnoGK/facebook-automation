import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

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

export class ListTopicCategoriesDto {
  @ApiPropertyOptional({
    description: 'Filter categories by enabled status',
  })
  @IsOptional()
  @Transform(transformBooleanQuery)
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({
    description: 'Include soft-deleted categories in the response',
    default: false,
  })
  @IsOptional()
  @Transform(transformBooleanQuery)
  @IsBoolean()
  includeDeleted? = false;
}
