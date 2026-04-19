import { ApiProperty } from '@nestjs/swagger';

export class RunReviewUsageDto {
  @ApiProperty()
  inputTokens!: number;

  @ApiProperty()
  outputTokens!: number;

  @ApiProperty()
  webSearchCount!: number;

  @ApiProperty()
  estimatedCostUsd!: number;
}

export class RunReviewResultDto {
  @ApiProperty()
  categoryId!: string;

  @ApiProperty()
  categorySlug!: string;

  @ApiProperty()
  createdCount!: number;

  @ApiProperty()
  skippedCount!: number;

  @ApiProperty({ type: () => RunReviewUsageDto })
  usage!: RunReviewUsageDto;

  @ApiProperty({ type: () => [String] })
  suggestionIds!: string[];
}
