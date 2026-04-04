import { Injectable, NotImplementedException } from '@nestjs/common';
import { PostAnalyticsRepository } from './analytics.repository';
import type { PostAnalyticsEntity } from './entities/post-analytics.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly postAnalyticsRepository: PostAnalyticsRepository,
  ) {}

  async getPostAnalytics(postId: number): Promise<PostAnalyticsEntity[]> {
    void this.postAnalyticsRepository;
    void postId;
    throw new NotImplementedException(
      'AnalyticsService.getPostAnalytics is not implemented yet.',
    );
  }
}
