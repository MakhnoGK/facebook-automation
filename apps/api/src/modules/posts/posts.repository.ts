import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { CreateRawPostDto, PostStatus } from '@facebook-automation/shared';
import { PostEntity, PostSourceName } from './entities/post.entity';
import {
  POST_ORDER_DIRECTIONS,
  POST_ORDER_FIELDS,
  PostFiltersDto,
} from './dto/post-filters.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';

export interface FindPostsResult {
  data: PostEntity[];
  total: number;
}

export interface PostStats {
  pendingReview: number;
  approved: number;
  published: number;
  rejected: number;
  suggestedForGroups: number;
}

export interface CreateManualAssistedPostDto {
  rawContext: string;
  sourceUrl?: string;
}

export interface CreateSuggestionPostDto {
  sourceTitle: string;
  rawContent: string;
  sourceSuggestionId: string;
  sources?: Array<{ url: string; title: string }>;
  status?: PostStatus;
}

@Injectable()
export class PostsRepository {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
  ) {}

  async findBySourceUrl(url: string): Promise<PostEntity | null> {
    return this.postRepository
      .createQueryBuilder('post')
      .where('post.source_url = :url', { url })
      .getOne();
  }

  async findBySourceSuggestionId(
    suggestionId: string,
  ): Promise<PostEntity | null> {
    return this.postRepository
      .createQueryBuilder('post')
      .where('post.source_suggestion_id = :suggestionId', { suggestionId })
      .getOne();
  }

  async createFromSuggestion(
    dto: CreateSuggestionPostDto,
  ): Promise<PostEntity> {
    const now = new Date();
    const post = this.postRepository.create({
      sourceUrl: `suggestion://${dto.sourceSuggestionId}`,
      sourceTitle: dto.sourceTitle,
      sourceName: PostSourceName.MANUAL,
      sourceSuggestionId: dto.sourceSuggestionId,
      rawContent: dto.rawContent,
      publishedAt: now,
      status: dto.status ?? PostStatus.DRAFT,
      createdBy: 'topic_suggestion',
      sources: (dto.sources ?? []) as unknown as PostEntity['sources'],
    });

    return this.postRepository.save(post);
  }

  async findById(id: number): Promise<PostEntity | null> {
    return this.postRepository
      .createQueryBuilder('post')
      .where('post.id = :id', { id })
      .getOne();
  }

  async create(dto: CreateRawPostDto): Promise<PostEntity> {
    const post = this.postRepository.create({
      sourceUrl: dto.sourceUrl,
      sourceTitle: dto.sourceTitle,
      sourceName: dto.sourceName as PostSourceName,
      rawContent: dto.rawContent,
      publishedAt: new Date(dto.publishedAt),
      status: PostStatus.DRAFT,
    });
    return this.postRepository.save(post);
  }

  async createManualAssisted(
    dto: CreateManualAssistedPostDto,
  ): Promise<PostEntity> {
    const now = new Date();
    const normalizedContext = dto.rawContext.trim();
    const normalizedSourceUrl = dto.sourceUrl?.trim();
    const sourceTitle = this.buildManualSourceTitle(normalizedContext);
    const post = this.postRepository.create({
      sourceUrl:
        normalizedSourceUrl !== undefined && normalizedSourceUrl !== ''
          ? normalizedSourceUrl
          : `manual://assisted/${randomUUID()}`,
      sourceTitle,
      sourceName: PostSourceName.MANUAL,
      rawContent: normalizedContext,
      publishedAt: now,
      status: PostStatus.DRAFT,
      createdBy: 'manual_assisted',
      sources: [],
    });

    return this.postRepository.save(post);
  }

  async findAll(filters: PostFiltersDto): Promise<FindPostsResult> {
    const orderByColumnMap: Record<(typeof POST_ORDER_FIELDS)[number], string> = {
      createdAt: 'post.created_at',
      scorerScore: 'post.scorer_score',
      scheduledAt: 'post.scheduled_at',
    };
    const orderDirectionMap: Record<
      (typeof POST_ORDER_DIRECTIONS)[number],
      'ASC' | 'DESC'
    > = {
      ASC: 'ASC',
      DESC: 'DESC',
    };
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const query = this.postRepository
      .createQueryBuilder('post')
      .where('1 = 1')
      .orderBy(
        orderByColumnMap[filters.orderBy ?? 'createdAt'],
        orderDirectionMap[filters.order ?? 'DESC'],
        'NULLS LAST',
      )
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.includeCounts) {
      query
        .loadRelationCountAndMap('post.contentVersionsCount', 'post.contentVersions')
        .loadRelationCountAndMap('post.imagesCount', 'post.images');
    }

    if (filters.status) {
      query.andWhere('post.status = :status', { status: filters.status });
    }

    if (filters.sourceName) {
      query.andWhere('post.source_name = :sourceName', {
        sourceName: filters.sourceName,
      });
    }

    if (filters.recommendation) {
      query.andWhere('post.scorer_recommendation = :recommendation', {
        recommendation: filters.recommendation,
      });
    }

    if (filters.suggestedForGroups !== undefined) {
      query.andWhere('post.suggested_for_groups = :suggestedForGroups', {
        suggestedForGroups: filters.suggestedForGroups,
      });
    }

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
    };
  }

  async save(post: PostEntity): Promise<PostEntity> {
    return this.postRepository.save(post);
  }

  async updateGenerated(
    post: PostEntity,
    dto: UpdateGeneratedPostDto,
  ): Promise<PostEntity> {
    const updatedPost = this.postRepository.merge(post, {
      generatedText: dto.generatedText,
      imagePrompt: dto.imagePrompt,
      systemNote: null,
      status: PostStatus.GENERATED,
    });

    return this.postRepository.save(updatedPost);
  }

  async updateImage(post: PostEntity, imageUrl: string): Promise<PostEntity> {
    const updatedPost = this.postRepository.merge(post, {
      imageUrl,
      systemNote: null,
      status: PostStatus.SCORED,
    });

    return this.postRepository.save(updatedPost);
  }

  async getStats(): Promise<PostStats> {
    const rawStats = await this.postRepository
      .createQueryBuilder('post')
      .select(
        "COUNT(*) FILTER (WHERE post.status = 'pending_review')",
        'pendingReview',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE post.status = 'approved')",
        'approved',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE post.status = 'published')",
        'published',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE post.status = 'rejected')",
        'rejected',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE post.suggested_for_groups = true AND post.status = 'pending_review')",
        'suggestedForGroups',
      )
      .getRawOne<{
        pendingReview: string;
        approved: string;
        published: string;
        rejected: string;
        suggestedForGroups: string;
      }>();

    return {
      pendingReview: Number(rawStats?.pendingReview ?? 0),
      approved: Number(rawStats?.approved ?? 0),
      published: Number(rawStats?.published ?? 0),
      rejected: Number(rawStats?.rejected ?? 0),
      suggestedForGroups: Number(rawStats?.suggestedForGroups ?? 0),
    };
  }

  private buildManualSourceTitle(rawContext: string): string {
    const normalized = rawContext
      .split(/\r?\n/u)
      .map((line) => line.trim())
      .find((line) => line !== '');

    if (!normalized) {
      return 'Manual assisted post';
    }

    return normalized.slice(0, 500);
  }
}
