import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';

export class MarkGeneratedDto {
  @ApiProperty({
    description: 'Primary key of the Post that was generated from this suggestion',
    example: 123,
  })
  @IsInt()
  @IsPositive()
  postId!: number;
}
