import {
  BadGatewayException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CreateRawPostDto, PostStatus } from '@facebook-automation/shared';
import { resolvePostImagesDirectory } from '../../common/storage/uploads-path';
import type { JsonObject } from '../../database/types/json.types';
import { PRODUCTION_JOB_NAMES } from '../jobs/constants/production-job.constants';
import { JobsRegistryService } from '../jobs/jobs-registry.service';
import { JobRunnerService } from '../jobs/services/job-runner.service';
import { FindPostsResponseDto } from './dto/find-posts-response.dto';
import { CreateInternalPostDto } from './dto/create-internal-post.dto';
import { CreateManualPostDto } from './dto/create-manual-post.dto';
import { PostFiltersDto } from './dto/post-filters.dto';
import { PostStatsDto } from './dto/post-stats.dto';
import { RegeneratePostContentDto } from './dto/regenerate-post-content.dto';
import { RejectPostDto } from './dto/reject-post.dto';
import { UploadGeneratedImageDto } from './dto/upload-generated-image.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostImageDto } from './dto/update-post-image.dto';
import { UpdateInternalPostDto } from './dto/update-internal-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { UpdatePostScoreDto } from './dto/update-post-score.dto';
import type { PostImageEntity } from './entities/post-image.entity';
import { PostContentVersionCreatedBy } from './entities/post-content-version.entity';
import { ActivePostVersionNotFoundException } from './exceptions/active-post-version-not-found.exception';
import { InvalidPostImageException } from './exceptions/invalid-post-image.exception';
import { InvalidPostStatusException } from './exceptions/invalid-post-status.exception';
import { PostNotFoundException } from './exceptions/post-not-found.exception';
import { PostImagesService } from './post-images.service';
import { PostVersionsService } from './post-versions.service';
import { PostsRepository } from './posts.repository';
import { PostEntity } from './entities/post.entity';

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);

  constructor(
    private readonly postsRepository: PostsRepository,
    private readonly postVersionsService: PostVersionsService,
    private readonly postImagesService: PostImagesService,
    @Optional()
    private readonly configService?: ConfigService<Record<string, unknown>, true>,
    @Optional()
    @Inject(forwardRef(() => JobsRegistryService))
    private readonly jobsRegistryService?: JobsRegistryService,
    @Optional()
    @Inject(forwardRef(() => JobRunnerService))
    private readonly jobRunnerService?: JobRunnerService,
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

  async createFromSuggestion(
    dto: CreateInternalPostDto,
  ): Promise<PostEntity> {
    const existing = await this.postsRepository.findBySourceSuggestionId(
      dto.sourceSuggestionId,
    );
    if (existing) {
      return existing;
    }
    return this.postsRepository.createFromSuggestion({
      sourceTitle: dto.sourceTitle,
      rawContent: dto.rawContent,
      sourceSuggestionId: dto.sourceSuggestionId,
      ...(dto.sources !== undefined ? { sources: dto.sources } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    });
  }

  async createManualPost(dto: CreateManualPostDto): Promise<PostEntity> {
    const createDto =
      dto.sourceUrl !== undefined
        ? {
            rawContext: dto.rawContext,
            sourceUrl: dto.sourceUrl,
          }
        : {
            rawContext: dto.rawContext,
          };
    const post = await this.postsRepository.createManualAssisted(createDto);

    await this.enqueueJob(PRODUCTION_JOB_NAMES.CONTENT_GENERATOR, {
      source: 'manual',
      postIds: [post.id],
    });

    return this.hydratePostForRead(post);
  }

  async findAll(filters: PostFiltersDto): Promise<FindPostsResponseDto> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const { data, total } = await this.postsRepository.findAll(filters);
    const hydratedData = await Promise.all(
      data.map((post) => this.hydratePostForRead(post)),
    );

    return {
      data: hydratedData,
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

    return this.hydratePostForRead(post);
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
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    if (post.status === PostStatus.PUBLISHED) {
      throw new InvalidPostStatusException(
        `Cannot edit post with status: ${post.status}`,
      );
    }

    const activeVersion = await this.postVersionsService.findActive(id);
    const nextGeneratedText =
      dto.generatedText ?? activeVersion?.textContent ?? post.generatedText;
    const nextImagePrompt =
      dto.imagePrompt !== undefined
        ? dto.imagePrompt
        : activeVersion?.imagePrompt ?? post.imagePrompt;
    const shouldCreateContentVersion =
      dto.generatedText !== undefined || dto.imagePrompt !== undefined;

    if (shouldCreateContentVersion && nextGeneratedText !== null) {
      const isChangedFromActive =
        nextGeneratedText !== (activeVersion?.textContent ?? post.generatedText) ||
        nextImagePrompt !== (activeVersion?.imagePrompt ?? post.imagePrompt);

      if (isChangedFromActive) {
        await this.postVersionsService.create(id, {
          textContent: nextGeneratedText,
          ...(nextImagePrompt !== null ? { imagePrompt: nextImagePrompt } : {}),
          ...(activeVersion?.score !== null && activeVersion?.score !== undefined
            ? { score: activeVersion.score }
            : {}),
          ...(activeVersion?.scorerSuggestions !== null &&
          activeVersion?.scorerSuggestions !== undefined
            ? { scorerSuggestions: activeVersion.scorerSuggestions }
            : {}),
          createdBy: PostContentVersionCreatedBy.MANUAL_REGENERATION,
        });
      }
    }

    if (dto.scheduledAt !== undefined) {
      post.scheduledAt = new Date(dto.scheduledAt);
    }

    const savedPost =
      dto.scheduledAt !== undefined
        ? await this.postsRepository.save(post)
        : post;

    return this.hydratePostForRead(savedPost);
  }

  async updateInternalPost(
    id: number,
    dto: UpdateInternalPostDto,
  ): Promise<PostEntity> {
    const post = await this.findById(id);

    if (dto.status !== undefined) {
      post.status = dto.status;
    }

    if (dto.systemNote !== undefined) {
      post.systemNote = dto.systemNote;
    }

    if (dto.sources !== undefined) {
      post.sources = dto.sources.map((source) => ({
        url: source.url,
        title: source.title,
      })) as JsonObject[];
    }

    if (dto.sourceSuggestionId !== undefined) {
      post.sourceSuggestionId = dto.sourceSuggestionId;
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

  async uploadGeneratedImage(
    id: number,
    dto: UploadGeneratedImageDto,
  ): Promise<PostImageEntity> {
    const normalizedBase64 = dto.base64Data.trim();
    const imageBuffer = Buffer.from(normalizedBase64, 'base64');

    if (normalizedBase64 === '' || imageBuffer.length === 0) {
      throw new InvalidPostImageException('Generated image payload must not be empty');
    }

    const uploadResult = await this.uploadImage(id, imageBuffer, dto.mimeType);

    return this.postImagesService.createGeneratedImage(
      id,
      uploadResult.imageUrl,
      dto.promptUsed?.trim() || null,
      uploadResult.storagePath,
    );
  }

  async triggerRegeneration(
    id: number,
    dto: RegeneratePostContentDto,
  ): Promise<void> {
    const hasImprovementHint =
      typeof dto.improvementHint === 'string' && dto.improvementHint.trim() !== '';

    if (!hasImprovementHint) {
      await this.findById(id);
      await this.enqueueJob(PRODUCTION_JOB_NAMES.IMAGE_GENERATOR, {
        source: 'manual-image-regeneration',
        postIds: [id],
      });
      return;
    }
    const activeVersion = await this.postVersionsService.findActive(id);

    if (!activeVersion) {
      throw new ActivePostVersionNotFoundException(id);
    }

    await this.enqueueJob(PRODUCTION_JOB_NAMES.CONTENT_GENERATOR, {
      source: 'manual-regeneration',
      postIds: [id],
      improvementHint: dto.improvementHint ?? null,
    });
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

  private async hydratePostForRead(post: PostEntity): Promise<PostEntity> {
    const [activeVersion, activeImage] = await Promise.all([
      this.postVersionsService.findActive(post.id),
      this.postImagesService.findActive(post.id),
    ]);

    const hydratedPost = Object.assign(new PostEntity(), post);

    if (activeVersion) {
      hydratedPost.generatedText = activeVersion.textContent;
      hydratedPost.imagePrompt = activeVersion.imagePrompt;
      hydratedPost.scorerImprovement = activeVersion.scorerSuggestions;

      const parsedScore = this.parseActiveVersionScore(activeVersion.score);

      if (parsedScore.value !== undefined) {
        hydratedPost.scorerScore = parsedScore.value;
      }

      if (parsedScore.recommendation !== undefined) {
        hydratedPost.scorerRecommendation = parsedScore.recommendation;
      }

      if (parsedScore.dimensions !== undefined) {
        hydratedPost.scorerDimensions = parsedScore.dimensions;
      }

      if (parsedScore.reasoning !== undefined) {
        hydratedPost.scorerReasoning = parsedScore.reasoning;
      }

      if (parsedScore.suggestedForGroups !== undefined) {
        hydratedPost.suggestedForGroups = parsedScore.suggestedForGroups;
      }
    }

    if (activeImage) {
      hydratedPost.imageUrl = activeImage.url;
    }

    return hydratedPost;
  }

  private async enqueueJob(
    jobName: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    if (this.jobsRegistryService === undefined) {
      throw new BadGatewayException(
        `Job registry is not available for "${jobName}"`,
      );
    }

    const job = this.jobsRegistryService.findByName(jobName);

    if (job === null) {
      throw new BadGatewayException(`Job "${jobName}" is not registered`);
    }

    if (this.jobRunnerService === undefined) {
      throw new BadGatewayException(
        `Job runner is not available for "${jobName}"`,
      );
    }

    await this.jobRunnerService.run(job, {
      triggerSource: 'http',
      payload,
    });
  }

  private parseActiveVersionScore(score: JsonObject | null): {
    value?: number;
    recommendation?: string;
    dimensions?: JsonObject;
    reasoning?: string;
    suggestedForGroups?: boolean;
  } {
    if (!score) {
      return {};
    }

    const parsed: {
      value?: number;
      recommendation?: string;
      dimensions?: JsonObject;
      reasoning?: string;
      suggestedForGroups?: boolean;
    } = {};

    if (typeof score.value === 'number') {
      parsed.value = score.value;
    }

    if (typeof score.recommendation === 'string') {
      parsed.recommendation = score.recommendation;
    }

    if (
      typeof score.dimensions === 'object' &&
      score.dimensions !== null &&
      !Array.isArray(score.dimensions)
    ) {
      parsed.dimensions = score.dimensions;
    }

    if (typeof score.reasoning === 'string') {
      parsed.reasoning = score.reasoning;
    }

    if (typeof score.suggestedForGroups === 'boolean') {
      parsed.suggestedForGroups = score.suggestedForGroups;
    }

    return parsed;
  }
}
