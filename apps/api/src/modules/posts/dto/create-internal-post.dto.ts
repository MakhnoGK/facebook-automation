import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PostStatus } from '@facebook-automation/shared';
import { PostSourceReferenceDto } from './update-internal-post.dto';

export class CreateInternalPostDto {
  @ApiProperty({ maxLength: 500 })
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  sourceTitle!: string;

  @ApiProperty({ maxLength: 50000 })
  @IsString()
  @MinLength(1)
  @MaxLength(50000)
  rawContent!: string;

  @ApiProperty({
    description: 'UUID of the topic suggestion this post is generated from',
  })
  @IsUUID()
  sourceSuggestionId!: string;

  @ApiPropertyOptional({ type: PostSourceReferenceDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PostSourceReferenceDto)
  sources?: PostSourceReferenceDto[];

  @ApiPropertyOptional({ enum: PostStatus, default: PostStatus.DRAFT })
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;
}
