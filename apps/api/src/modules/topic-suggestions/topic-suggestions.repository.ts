import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostStatus } from '@facebook-automation/shared';
import { PostEntity } from '../posts/entities/post.entity';
import { ListSuggestionsDto } from './dto/list-suggestions.dto';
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

  async findAll(
    filters: ListSuggestionsDto,
  ): Promise<{ items: TopicSuggestion[]; total: number }> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const query = this.topicSuggestionRepository
      .createQueryBuilder('topicSuggestion')
      .leftJoinAndSelect('topicSuggestion.category', 'category')
      .orderBy('topicSuggestion.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.categoryId !== undefined) {
      query.andWhere('topicSuggestion.category_id = :categoryId', {
        categoryId: filters.categoryId,
      });
    }

    if (filters.status !== undefined) {
      query.andWhere('topicSuggestion.status = :status', {
        status: filters.status,
      });
    }

    const [items, total] = await query.getManyAndCount();

    return {
      items,
      total,
    };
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
