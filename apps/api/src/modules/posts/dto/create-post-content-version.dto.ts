import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import type { JsonObject } from '../../../database/types/json.types';
import { PostContentVersionCreatedBy } from '../entities/post-content-version.entity';

export class CreatePostContentVersionDto {
  @ApiProperty()
  @IsString()
  @MaxLength(10000)
  textContent!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  imagePrompt?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  score?: JsonObject;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  scorerSuggestions?: string;

  @ApiProperty({ enum: PostContentVersionCreatedBy })
  @IsEnum(PostContentVersionCreatedBy)
  createdBy!: PostContentVersionCreatedBy;
}
