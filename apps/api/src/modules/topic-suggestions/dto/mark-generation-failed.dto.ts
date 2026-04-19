import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class MarkGenerationFailedDto {
  @ApiProperty({
    description: 'Human-readable error message from the failing stage',
    maxLength: 2000,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  errorMessage!: string;

  @ApiPropertyOptional({
    description:
      'Short stage identifier, e.g. "claude_rewrite", "dalle_image", "scoring", "post_creation"',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  failedStage?: string;
}
