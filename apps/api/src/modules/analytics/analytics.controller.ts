import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import type { PostAnalyticsEntity } from './entities/post-analytics.entity';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('posts/:postId')
  async getPostAnalytics(
    @Param('postId', ParseIntPipe) postId: number,
  ): Promise<PostAnalyticsEntity[]> {
    return this.analyticsService.getPostAnalytics(postId);
  }
}
