import { ApiProperty } from '@nestjs/swagger';

export class PostStatsDto {
  @ApiProperty()
  pendingReview!: number;

  @ApiProperty()
  approved!: number;

  @ApiProperty()
  published!: number;

  @ApiProperty()
  rejected!: number;

  @ApiProperty()
  suggestedForGroups!: number;
}
