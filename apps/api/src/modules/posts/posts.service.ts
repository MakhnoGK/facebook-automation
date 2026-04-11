import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CreateRawPostDto, PostStatus } from '@facebook-automation/shared';
import { resolvePostImagesDirectory } from '../../common/storage/uploads-path';
import type { AppConfig } from '../../config/app.config';
import type { JsonObject } from '../../database/types/json.types';
import { FindPostsResponseDto } from './dto/find-posts-response.dto';
import { PostFiltersDto } from './dto/post-filters.dto';
import { PostStatsDto } from './dto/post-stats.dto';
import { RegeneratePostContentDto } from './dto/regenerate-post-content.dto';
import { RejectPostDto } from './dto/reject-post.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostImageDto } from './dto/update-post-image.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { UpdatePostScoreDto } from './dto/update-post-score.dto';
import { ActivePostVersionNotFoundException } from './exceptions/active-post-version-not-found.exception';
import { InvalidPostImageException } from './exceptions/invalid-post-image.exception';
import { InvalidPostStatusException } from './exceptions/invalid-post-status.exception';
import { PostNotFoundException } from './exceptions/post-not-found.exception';
import { PostVersionsService } from './post-versions.service';
import { PostsRepository } from './posts.repository';
import type { PostEntity } from './entities/post.entity';

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);

  constructor(
    private readonly postsRepository: PostsRepository,
    private readonly postVersionsService: PostVersionsService,
    private readonly configService: ConfigService<{ app: AppConfig }, true>,
  ) {}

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

  async findAll(filters: PostFiltersDto): Promise<FindPostsResponseDto> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const { data, total } = await this.postsRepository.findAll(filters);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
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

  async findById(id: number): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    return post;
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

  async approvePost(id: number): Promise<PostEntity> {
    const post = await this.findById(id);

    if (post.status !== PostStatus.PENDING_REVIEW) {
      throw new InvalidPostStatusException(
        'Post must be in pending_review status to approve',
      );
    }

    post.status = PostStatus.APPROVED;

    return this.postsRepository.save(post);
  }

  async rejectPost(id: number, dto: RejectPostDto): Promise<PostEntity> {
    const post = await this.findById(id);

    if (post.status === PostStatus.PUBLISHED) {
      throw new InvalidPostStatusException(
        'Published posts cannot be rejected',
      );
    }

    post.status = PostStatus.REJECTED;
    post.systemNote =
      dto.reason && dto.reason.trim() !== '' ? dto.reason.trim() : null;

    return this.postsRepository.save(post);
  }

  async updatePost(id: number, dto: UpdatePostDto): Promise<PostEntity> {
    const post = await this.findById(id);

    if (post.status === PostStatus.PUBLISHED) {
      throw new InvalidPostStatusException(
        `Cannot edit post with status: ${post.status}`,
      );
    }

    if (dto.generatedText !== undefined) {
      post.generatedText = dto.generatedText;
    }

    if (dto.imagePrompt !== undefined) {
      post.imagePrompt = dto.imagePrompt;
    }

    if (dto.scheduledAt !== undefined) {
      post.scheduledAt = new Date(dto.scheduledAt);
    }

    return this.postsRepository.save(post);
  }

  async getStats(): Promise<PostStatsDto> {
    return this.postsRepository.getStats();
  }

  async updatePostAfterPublish(post: PostEntity): Promise<PostEntity> {
    return this.postsRepository.save(post);
  }

  async uploadImage(
    id: number,
    imageBuffer: Buffer,
    mimeType: string,
  ): Promise<{ imageUrl: string; storagePath: string }> {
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

    return { imageUrl, storagePath: filePath };
  }

  async triggerRegeneration(
    id: number,
    dto: RegeneratePostContentDto,
  ): Promise<void> {
    const post = await this.findById(id);
    const activeVersion = await this.postVersionsService.findActive(id);

    if (!activeVersion) {
      throw new ActivePostVersionNotFoundException(id);
    }

    const appConfig = this.configService.get('app', { infer: true });

    if (appConfig.n8nWebhookUrl === '') {
      throw new InternalServerErrorException(
        'N8N_WEBHOOK_URL is not configured',
      );
    }

    const response = await fetch(appConfig.n8nWebhookUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        postId: post.id,
        textContent: activeVersion.textContent,
        imagePrompt: activeVersion.imagePrompt,
        improvementHint: dto.improvementHint ?? null,
      }),
    });

    if (!response.ok) {
      throw new BadGatewayException(
        `Failed to trigger regeneration webhook. HTTP ${response.status}`,
      );
    }

    this.logger.log(`Triggered regeneration webhook for post ${post.id}`);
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
