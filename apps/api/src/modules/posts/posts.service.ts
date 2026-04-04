import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateRawPostDto } from '@facebook-automation/shared';
import { PostsRepository } from './posts.repository';
import { PostFiltersDto } from './dto/post-filters.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostStatusDto } from './dto/update-post-status.dto';
import type { PostEntity } from './entities/post.entity';

@Injectable()
export class PostsService {
  constructor(private readonly postsRepository: PostsRepository) {}

  async ingestRawPost(
    dto: CreateRawPostDto,
  ): Promise<{ id: number; isDuplicate: boolean }> {
    const existing = await this.postsRepository.findBySourceUrl(dto.sourceUrl);
    if (existing) {
      return { id: existing.id, isDuplicate: true };
    }
    const post = await this.postsRepository.create(dto);
    return { id: post.id, isDuplicate: false };
  }

  async findAll(filters: PostFiltersDto): Promise<PostEntity[]> {
    return this.postsRepository.findAll(filters);
  }

  async updateGenerated(
    id: number,
    dto: UpdateGeneratedPostDto,
  ): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new NotFoundException(`Post with id ${id} was not found`);
    }

    return this.postsRepository.updateGenerated(post, dto);
  }

  async updateStatus(id: number, dto: UpdatePostStatusDto): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new NotFoundException(`Post with id ${id} was not found`);
    }

    post.status = dto.status;

    return this.postsRepository.save(post);
  }
}
