import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PostStatus } from '@facebook-automation/shared';

export class PostSourceReferenceDto {
  @IsUrl()
  url!: string;

  @IsString()
  @MaxLength(500)
  title!: string;
}

export class UpdateInternalPostDto {
  @ApiPropertyOptional({ enum: PostStatus })
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  systemNote?: string;

  @ApiPropertyOptional({ type: PostSourceReferenceDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PostSourceReferenceDto)
  sources?: PostSourceReferenceDto[];

  @ApiPropertyOptional({
    description: 'UUID of the topic suggestion this post was generated from',
  })
  @IsOptional()
  @IsUUID()
  sourceSuggestionId?: string;
}
