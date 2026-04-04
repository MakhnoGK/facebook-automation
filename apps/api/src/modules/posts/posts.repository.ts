import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateRawPostDto, PostStatus } from '@facebook-automation/shared';
import { PostEntity, PostSourceName } from './entities/post.entity';
import { PostFiltersDto } from './dto/post-filters.dto';

@Injectable()
export class PostsRepository {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
  ) {}

  async findBySourceUrl(url: string): Promise<PostEntity | null> {
    return this.postRepository.findOne({ where: { sourceUrl: url } });
  }

  async create(dto: CreateRawPostDto): Promise<PostEntity> {
    const post = this.postRepository.create({
      sourceUrl: dto.sourceUrl,
      sourceTitle: dto.sourceTitle,
      sourceName: dto.sourceName as PostSourceName,
      rawContent: dto.rawContent,
      publishedAt: new Date(dto.publishedAt),
      status: PostStatus.PENDING,
    });
    return this.postRepository.save(post);
  }

  findAll(_filters: PostFiltersDto): Promise<PostEntity[]> {
    return Promise.resolve([]);
  }
}
