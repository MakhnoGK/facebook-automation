import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostAnalyticsEntity } from './entities/post-analytics.entity';
import { AnalyticsController } from './analytics.controller';
import { PostAnalyticsRepository } from './analytics.repository';
import { AnalyticsService } from './analytics.service';

@Module({
  imports: [TypeOrmModule.forFeature([PostAnalyticsEntity])],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, PostAnalyticsRepository],
  exports: [AnalyticsService, PostAnalyticsRepository],
})
export class AnalyticsModule {}
