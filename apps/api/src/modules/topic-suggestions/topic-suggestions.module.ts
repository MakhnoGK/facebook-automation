import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostEntity } from '../posts/entities/post.entity';
import { TopicCategory } from '../topic-categories/entities/topic-category.entity';
import { WorkflowRunEntity } from '../workflows/entities/workflow-run.entity';
import { TopicSuggestion } from './entities/topic-suggestion.entity';
import { TopicSuggestionsRepository } from './topic-suggestions.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TopicSuggestion,
      TopicCategory,
      PostEntity,
      WorkflowRunEntity,
    ]),
  ],
  providers: [TopicSuggestionsRepository],
  exports: [TopicSuggestionsRepository],
})
export class TopicSuggestionsModule {}
