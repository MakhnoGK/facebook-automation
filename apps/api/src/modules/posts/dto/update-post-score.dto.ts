import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const POST_SCORER_RECOMMENDATIONS = [
  'top',
  'standard',
  'review',
] as const;

export type PostScorerRecommendation =
  (typeof POST_SCORER_RECOMMENDATIONS)[number];

export class UpdatePostScoreDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10)
  scorerScore!: number;

  @IsIn(POST_SCORER_RECOMMENDATIONS)
  scorerRecommendation!: PostScorerRecommendation;

  @IsObject()
  scorerDimensions!: Record<string, number>;

  @IsString()
  @MaxLength(4000)
  scorerReasoning!: string;

  @IsString()
  @MaxLength(2000)
  scorerImprovement!: string;

  @IsBoolean()
  suggestedForGroups!: boolean;
}
