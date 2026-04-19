import { Type } from 'class-transformer';
import {
  IsArray,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class TriggerFromSuggestionSourceDto {
  @IsUrl()
  url!: string;

  @IsString()
  @MaxLength(500)
  title!: string;

  @IsOptional()
  @IsISO8601()
  publishedAt?: string;
}

export class TriggerFromSuggestionDto {
  @IsUUID()
  suggestionId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(300)
  titleUk!: string;

  @IsString()
  @MinLength(1)
  summaryUk!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TriggerFromSuggestionSourceDto)
  sources!: TriggerFromSuggestionSourceDto[];

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  categorySlug!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  categoryNameUk!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  promptHints?: string;
}
