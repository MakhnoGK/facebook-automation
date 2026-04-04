import { Injectable, NotImplementedException } from '@nestjs/common';
import { PostsRepository } from './posts.repository';
import type { PostEntity } from './entities/post.entity';

@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  async listPosts(): Promise<PostEntity[]> {
    void this.postsRepository;
    throw new NotImplementedException(
      'PostsService.listPosts is not implemented yet.',
    );
  }

  async getPostById(id: number): Promise<PostEntity | null> {
    void this.postsRepository;
    void id;
    throw new NotImplementedException(
      'PostsService.getPostById is not implemented yet.',
    );
  }
}
