import { Injectable } from '@nestjs/common';
import { CreateRawPostDto } from '@facebook-automation/shared';
import { PostsRepository } from './posts.repository';

@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  async ingestRawPost(
    dto: CreateRawPostDto,
  ): Promise<{ id: number; isDuplicate: boolean }> {
    const existing = await this.postsRepository.findBySourceUrl(dto.sourceUrl);
    if (existing) {
      return { id: existing.id, isDuplicate: true };
    }
    const post = await this.postsRepository.create(dto);
    return { id: post.id, isDuplicate: false };
  }
}
