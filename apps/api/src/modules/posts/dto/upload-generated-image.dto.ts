import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UploadGeneratedImageDto {
  @ApiProperty()
  @IsString()
  @MaxLength(20_000_000)
  base64Data!: string;

  @ApiProperty({
    enum: ['image/png', 'image/jpeg'],
  })
  @IsIn(['image/png', 'image/jpeg'])
  mimeType!: 'image/png' | 'image/jpeg';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  promptUsed?: string;
}
