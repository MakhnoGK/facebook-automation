import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdatePostDto {
  @ApiPropertyOptional({
    description: 'Updated generated text for the Facebook post',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  generatedText?: string;

  @ApiPropertyOptional({
    description: 'Updated prompt used to generate an image',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  imagePrompt?: string;

  @ApiPropertyOptional({
    description: 'Optional ISO 8601 scheduled publish datetime',
    format: 'date-time',
  })
  @IsOptional()
  @IsISO8601()
  scheduledAt?: string;
}
