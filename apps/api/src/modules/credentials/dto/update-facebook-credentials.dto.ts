import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateFacebookCredentialsDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  user_access_token!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  page_access_token?: string;

  @ApiProperty({
    description: 'ISO timestamp when the refreshed user token expires',
  })
  @IsISO8601()
  expires_at!: string;
}
