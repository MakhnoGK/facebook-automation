import { ApiProperty } from '@nestjs/swagger';
import { PostEntity } from '../entities/post.entity';

export class PostsPaginationMetaDto {
  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}

export class FindPostsResponseDto {
  @ApiProperty({ type: () => [PostEntity] })
  data!: PostEntity[];

  @ApiProperty({ type: () => PostsPaginationMetaDto })
  meta!: PostsPaginationMetaDto;
}
