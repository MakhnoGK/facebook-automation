import { ApiProperty } from '@nestjs/swagger';
import { TopicSuggestion } from '../entities/topic-suggestion.entity';

export class FindTopicSuggestionsResponseDto {
  @ApiProperty({ type: () => [TopicSuggestion] })
  items!: TopicSuggestion[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;
}
