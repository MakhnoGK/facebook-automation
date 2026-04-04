import { Injectable, Logger } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CreateRawPostDto, PostStatus } from '@facebook-automation/shared';
import { resolvePostImagesDirectory } from '../../common/storage/uploads-path';
import type { JsonObject } from '../../database/types/json.types';
import { PostsRepository } from './posts.repository';
import { PostFiltersDto } from './dto/post-filters.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostImageDto } from './dto/update-post-image.dto';
import { UpdatePostScoreDto } from './dto/update-post-score.dto';
import { UpdatePostStatusDto } from './dto/update-post-status.dto';
import { InvalidPostImageException } from './exceptions/invalid-post-image.exception';
import { PostNotFoundException } from './exceptions/post-not-found.exception';
import type { PostEntity } from './entities/post.entity';

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);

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
      throw new PostNotFoundException(id);
    }

    return this.postsRepository.updateGenerated(post, dto);
  }

  async updateStatus(id: number, dto: UpdatePostStatusDto): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    post.status = dto.status;
    if (dto.systemNote !== undefined) {
      if (dto.systemNote === null || dto.systemNote.trim() === '') {
        post.systemNote = null;
      } else {
        post.systemNote = dto.systemNote;
      }
    }

    return this.postsRepository.save(post);
  }

  async updateImage(id: number, dto: UpdatePostImageDto): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    return this.postsRepository.updateImage(post, dto.imageUrl);
  }

  async updateScore(id: number, dto: UpdatePostScoreDto): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    post.scorerScore = dto.scorerScore;
    post.scorerRecommendation = dto.scorerRecommendation;
    post.scorerDimensions = dto.scorerDimensions as JsonObject;
    post.scorerReasoning = dto.scorerReasoning;
    post.scorerImprovement = dto.scorerImprovement;
    post.suggestedForGroups = dto.suggestedForGroups;
    post.systemNote = null;
    post.status = PostStatus.PENDING_REVIEW;

    return this.postsRepository.save(post);
  }

  async uploadImage(
    id: number,
    imageBuffer: Buffer,
    mimeType: string,
  ): Promise<{ imageUrl: string }> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    if (imageBuffer.length === 0) {
      throw new InvalidPostImageException('Image payload must not be empty');
    }

    const extension = this.resolveImageExtension(mimeType);
    const timestamp = Date.now();
    const fileName = `${post.id}-${timestamp}.${extension}`;
    const imagesDirectory = resolvePostImagesDirectory();
    const filePath = join(imagesDirectory, fileName);
    const imageUrl = `/uploads/images/${fileName}`;

    await mkdir(imagesDirectory, { recursive: true });
    await writeFile(filePath, imageBuffer);

    this.logger.log(`Stored generated image for post ${post.id} at ${imageUrl}`);

    return { imageUrl };
  }

  private resolveImageExtension(mimeType: string): string {
    if (mimeType === 'image/png') {
      return 'png';
    }

    if (mimeType === 'image/jpeg') {
      return 'jpg';
    }

    throw new InvalidPostImageException(
      `Unsupported image content type: ${mimeType || 'unknown'}`,
    );
  }
}
