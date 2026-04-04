import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateRawPostDto, PostStatus } from '@facebook-automation/shared';
import { PostEntity, PostSourceName } from './entities/post.entity';
import { POST_ORDER_DIRECTIONS, POST_ORDER_FIELDS, PostFiltersDto } from './dto/post-filters.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';

@Injectable()
export class PostsRepository {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
  ) {}

  async findBySourceUrl(url: string): Promise<PostEntity | null> {
    return this.postRepository.findOne({ where: { sourceUrl: url } });
  }

  async findById(id: number): Promise<PostEntity | null> {
    return this.postRepository.findOne({ where: { id } });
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

  async findAll(filters: PostFiltersDto): Promise<PostEntity[]> {
    const orderByColumnMap: Record<(typeof POST_ORDER_FIELDS)[number], string> = {
      createdAt: 'post.created_at',
      publishedAt: 'post.published_at',
      updatedAt: 'post.updated_at',
    };
    const orderDirectionMap: Record<(typeof POST_ORDER_DIRECTIONS)[number], 'ASC' | 'DESC'> = {
      asc: 'ASC',
      desc: 'DESC',
    };
    const query = this.postRepository
      .createQueryBuilder('post')
      .orderBy(
        orderByColumnMap[filters.orderBy ?? 'createdAt'],
        orderDirectionMap[filters.order ?? 'asc'],
      )
      .take(filters.limit ?? 20);

    if (filters.status) {
      query.where('post.status = :status', { status: filters.status });
    }

    return query.getMany();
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
}
