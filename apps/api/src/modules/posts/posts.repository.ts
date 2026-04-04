import { Injectable, NotImplementedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostEntity } from './entities/post.entity';

@Injectable()
export class PostsRepository {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
  ) {}

  async findAll(): Promise<PostEntity[]> {
    void this.postRepository;
    throw new NotImplementedException(
      'PostsRepository.findAll is not implemented yet.',
    );
  }

  async findById(id: number): Promise<PostEntity | null> {
    void this.postRepository;
    void id;
    throw new NotImplementedException(
      'PostsRepository.findById is not implemented yet.',
    );
  }
}
