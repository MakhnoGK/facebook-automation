import { ApiProperty } from '@nestjs/swagger';

export class FacebookCredentialsStatusDto {
  @ApiProperty({
    description: 'Current user access token used for the next refresh cycle',
  })
  user_access_token!: string;

  @ApiProperty()
  expires_at!: string;

  @ApiProperty()
  last_refreshed_at!: string;

  @ApiProperty()
  days_remaining!: number;
}
