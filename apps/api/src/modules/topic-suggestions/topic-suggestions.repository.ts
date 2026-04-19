import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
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
  ): Promise<{
    items: TopicSuggestion[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const page = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 20;
    const statuses = filters.status ?? [];
    const sortByColumn = filters.sortBy === 'expiresAt' ? 'expiresAt' : 'createdAt';
    const sortOrder = filters.sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const query = this.topicSuggestionRepository
      .createQueryBuilder('topicSuggestion')
      .leftJoinAndSelect('topicSuggestion.category', 'category')
      .orderBy(`topicSuggestion.${sortByColumn}`, sortOrder)
      .skip((page - 1) * pageSize)
      .take(pageSize);

    if (filters.categoryId !== undefined) {
      query.andWhere('topicSuggestion.category_id = :categoryId', {
        categoryId: filters.categoryId,
      });
    }

    if (statuses.length > 0) {
      query.andWhere('topicSuggestion.status IN (:...statuses)', {
        statuses,
      });
    }

    if (filters.search !== undefined && filters.search.trim() !== '') {
      query.andWhere(
        `topicSuggestion.title_uk ILIKE :search ESCAPE '\\'`,
        {
          search: `%${escapeLikePattern(filters.search.trim())}%`,
        },
      );
    }

    const [items, total] = await query.getManyAndCount();

    return {
      items,
      total,
      page,
      pageSize,
    };
  }

  async findByIds(ids: string[]): Promise<TopicSuggestion[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.topicSuggestionRepository.find({
      where: {
        id: In(ids),
      },
      relations: {
        category: true,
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

function escapeLikePattern(value: string): string {
  return value
    .replace(/\\/gu, '\\\\')
    .replace(/%/gu, '\\%')
    .replace(/_/gu, '\\_');
}
