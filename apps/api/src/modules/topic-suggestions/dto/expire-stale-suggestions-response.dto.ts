import { ApiProperty } from '@nestjs/swagger';

export class ExpireStaleSuggestionsResponseDto {
  @ApiProperty({
    description: 'Number of pending suggestions that were auto-expired',
    example: 3,
  })
  expiredCount!: number;
}
