import { Transform } from 'class-transformer';
import { IsIn, IsISO8601, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateRawPostDto {
  @IsUrl()
  sourceUrl!: string;

  @IsString()
  @MaxLength(500)
  sourceTitle!: string;

  @IsIn(['arxiv', 'devto', 'nasa_apod', 'reddit'])
  sourceName!: 'arxiv' | 'devto' | 'nasa_apod' | 'reddit';

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.slice(0, 50000) : value,
  )
  @IsString()
  rawContent!: string;

  @IsISO8601()
  publishedAt!: string;
}
