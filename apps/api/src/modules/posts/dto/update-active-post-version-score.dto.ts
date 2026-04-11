import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import type { JsonObject } from '../../../database/types/json.types';

export class UpdateActivePostVersionScoreDto {
  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  score?: JsonObject;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  scorerSuggestions?: string;
}
