import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { TopicCategory } from './entities/topic-category.entity';
import { TopicCategoriesController } from './topic-categories.controller';
import { TopicCategoriesRepository } from './topic-categories.repository';
import { TopicCategoriesService } from './topic-categories.service';

@Module({
  imports: [TypeOrmModule.forFeature([TopicCategory])],
  controllers: [TopicCategoriesController],
  providers: [
    TopicCategoriesService,
    TopicCategoriesRepository,
    ApiKeyGuard,
  ],
  exports: [TopicCategoriesService, TopicCategoriesRepository],
})
export class TopicCategoriesModule {}
