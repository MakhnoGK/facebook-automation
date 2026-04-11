import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PostImageSource } from '../entities/post-image.entity';

export class CreatePostImageDto {
  @ApiProperty()
  @IsString()
  @MaxLength(4000)
  url!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  storagePath?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  promptUsed?: string;

  @ApiProperty({ enum: PostImageSource })
  @IsEnum(PostImageSource)
  source!: PostImageSource;
}
