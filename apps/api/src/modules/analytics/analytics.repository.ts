import { Injectable, NotImplementedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostAnalyticsEntity } from './entities/post-analytics.entity';

@Injectable()
export class PostAnalyticsRepository {
  constructor(
    @InjectRepository(PostAnalyticsEntity)
    private readonly postAnalyticsRepository: Repository<PostAnalyticsEntity>,
  ) {}

  async findByPostId(postId: number): Promise<PostAnalyticsEntity[]> {
    void this.postAnalyticsRepository;
    void postId;
    throw new NotImplementedException(
      'PostAnalyticsRepository.findByPostId is not implemented yet.',
    );
  }
}
