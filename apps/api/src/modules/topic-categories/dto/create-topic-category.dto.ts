import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const TOPIC_CATEGORY_SLUG_PATTERN = /^[a-z][a-z0-9_-]{1,48}[a-z0-9]$/u;

export class CreateTopicCategoryDto {
  @ApiProperty({
    description: 'Stable machine-friendly category slug',
    pattern: TOPIC_CATEGORY_SLUG_PATTERN.source,
    minLength: 3,
    maxLength: 50,
  })
  @IsString()
  @Matches(TOPIC_CATEGORY_SLUG_PATTERN)
  @MaxLength(50)
  slug!: string;

  @ApiProperty({
    description: 'Ukrainian category display name',
    minLength: 1,
    maxLength: 100,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  nameUk!: string;

  @ApiPropertyOptional({
    description: 'Optional admin-facing category description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Optional prompt hints used by topic review prompts',
  })
  @IsOptional()
  @IsString()
  promptHints?: string;

  @ApiPropertyOptional({
    description: 'Whether this category is available for topic review runs',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  enabled? = true;

  @ApiPropertyOptional({
    description: 'How many suggestions should be requested for each run',
    minimum: 1,
    maximum: 10,
    default: 4,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  suggestionsPerRun? = 4;
}
