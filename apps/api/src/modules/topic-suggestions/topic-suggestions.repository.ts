import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostStatus } from '@facebook-automation/shared';
import { PostEntity } from '../posts/entities/post.entity';
import { TopicSuggestion } from './entities/topic-suggestion.entity';

@Injectable()
export class TopicSuggestionsRepository {
  constructor(
    @InjectRepository(TopicSuggestion)
    private readonly topicSuggestionRepository: Repository<TopicSuggestion>,
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
  ) {}

  create(payload: Partial<TopicSuggestion>): TopicSuggestion {
    return this.topicSuggestionRepository.create(payload);
  }

  async save(topicSuggestion: TopicSuggestion): Promise<TopicSuggestion> {
    return this.topicSuggestionRepository.save(topicSuggestion);
  }

  async findById(id: string): Promise<TopicSuggestion | null> {
    return this.topicSuggestionRepository.findOne({
      where: { id },
      relations: {
        category: true,
      },
    });
  }

  async findAll(): Promise<TopicSuggestion[]> {
    return this.topicSuggestionRepository.find({
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findRecentTitles(days: number): Promise<string[]> {
    const lookbackStart = new Date(
      Date.now() - days * 24 * 60 * 60 * 1000,
    );

    const recentSuggestions = await this.topicSuggestionRepository
      .createQueryBuilder('topicSuggestion')
      .select('DISTINCT topicSuggestion.title_uk', 'title')
      .where('topicSuggestion.created_at >= :lookbackStart', { lookbackStart })
      .getRawMany<{ title: string }>();

    const recentPublishedPosts = await this.postRepository
      .createQueryBuilder('post')
      .select('DISTINCT post.source_title', 'title')
      .where('post.status = :status', { status: PostStatus.PUBLISHED })
      .andWhere('post.published_at >= :lookbackStart', { lookbackStart })
      .getRawMany<{ title: string }>();

    const uniqueTitles = new Set<string>();

    for (const row of [...recentSuggestions, ...recentPublishedPosts]) {
      const title = row.title.trim();

      if (title !== '') {
        uniqueTitles.add(title);
      }
    }

    return [...uniqueTitles];
  }
}
