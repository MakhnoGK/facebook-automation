import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export class CreateManualPostDto {
  @ApiProperty({
    description: 'Short context hint used to research and generate a post',
    minLength: 10,
    maxLength: 1000,
  })
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  rawContext!: string;

  @ApiPropertyOptional({
    description: 'Optional source URL provided by the admin',
  })
  @IsOptional()
  @IsUrl()
  sourceUrl?: string;
}
