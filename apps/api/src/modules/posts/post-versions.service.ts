import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { JsonObject } from '../../database/types/json.types';
import { CreatePostContentVersionDto } from './dto/create-post-content-version.dto';
import { UpdateActivePostVersionScoreDto } from './dto/update-active-post-version-score.dto';
import {
  PostContentVersionCreatedBy,
  PostContentVersionEntity,
} from './entities/post-content-version.entity';
import { ActivePostVersionNotFoundException } from './exceptions/active-post-version-not-found.exception';
import { PostContentVersionNotFoundException } from './exceptions/post-content-version-not-found.exception';
import { PostNotFoundException } from './exceptions/post-not-found.exception';
import { PostContentVersionsRepository } from './post-content-versions.repository';
import { PostsRepository } from './posts.repository';

@Injectable()
export class PostVersionsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly postsRepository: PostsRepository,
    private readonly postContentVersionsRepository: PostContentVersionsRepository,
  ) {}

  async create(
    postId: number,
    dto: CreatePostContentVersionDto,
  ): Promise<PostContentVersionEntity> {
    await this.ensurePostExists(postId);

    return this.dataSource.transaction(async (manager) => {
      const versionsRepository = manager.getRepository(PostContentVersionEntity);

      await versionsRepository.update({ postId }, { isActive: false });

      const version = versionsRepository.create({
        postId,
        textContent: dto.textContent,
        imagePrompt: dto.imagePrompt ?? null,
        score: dto.score ?? null,
        scorerSuggestions: dto.scorerSuggestions ?? null,
        createdBy: dto.createdBy,
        isActive: true,
      });

      return versionsRepository.save(version);
    });
  }

  async activate(
    postId: number,
    versionId: string,
  ): Promise<PostContentVersionEntity> {
    await this.ensurePostExists(postId);

    return this.dataSource.transaction(async (manager) => {
      const versionsRepository = manager.getRepository(PostContentVersionEntity);
      const version = await versionsRepository.findOne({
        where: { id: versionId, postId },
      });

      if (!version) {
        throw new PostContentVersionNotFoundException(postId, versionId);
      }

      await versionsRepository.update({ postId }, { isActive: false });
      version.isActive = true;

      return versionsRepository.save(version);
    });
  }

  async findAll(postId: number): Promise<PostContentVersionEntity[]> {
    await this.ensurePostExists(postId);
    const versions = await this.postContentVersionsRepository.findAllByPostId(postId);

    if (versions.length > 0) {
      return versions;
    }

    const legacyVersion = await this.ensureLegacyVersion(postId);

    if (!legacyVersion) {
      return [];
    }

    return this.postContentVersionsRepository.findAllByPostId(postId);
  }

  async findActive(postId: number): Promise<PostContentVersionEntity | null> {
    await this.ensurePostExists(postId);
    const activeVersion =
      await this.postContentVersionsRepository.findActiveByPostId(postId);

    if (activeVersion) {
      return activeVersion;
    }

    return this.ensureLegacyVersion(postId);
  }

  async findActiveOrThrow(postId: number): Promise<PostContentVersionEntity> {
    const version = await this.findActive(postId);

    if (!version) {
      throw new ActivePostVersionNotFoundException(postId);
    }

    return version;
  }

  async updateActiveScore(
    postId: number,
    dto: UpdateActivePostVersionScoreDto,
  ): Promise<PostContentVersionEntity> {
    await this.ensurePostExists(postId);

    return this.dataSource.transaction(async (manager) => {
      const versionsRepository = manager.getRepository(PostContentVersionEntity);
      const activeVersion = await versionsRepository.findOne({
        where: { postId, isActive: true },
      });

      if (!activeVersion) {
        throw new ActivePostVersionNotFoundException(postId);
      }

      if (dto.score !== undefined) {
        activeVersion.score = dto.score;
      }

      if (dto.scorerSuggestions !== undefined) {
        activeVersion.scorerSuggestions = dto.scorerSuggestions;
      }

      return versionsRepository.save(activeVersion);
    });
  }

  async createAutomatedVersion(
    postId: number,
    textContent: string,
    imagePrompt: string | null,
  ): Promise<PostContentVersionEntity> {
    const dto: CreatePostContentVersionDto = {
      textContent,
      createdBy: PostContentVersionCreatedBy.AUTOMATED,
    };

    if (imagePrompt !== null) {
      dto.imagePrompt = imagePrompt;
    }

    return this.create(postId, dto);
  }

  async createManualVersion(
    postId: number,
    textContent: string,
    imagePrompt: string | null,
  ): Promise<PostContentVersionEntity> {
    const dto: CreatePostContentVersionDto = {
      textContent,
      createdBy: PostContentVersionCreatedBy.MANUAL_REGENERATION,
    };

    if (imagePrompt !== null) {
      dto.imagePrompt = imagePrompt;
    }

    return this.create(postId, dto);
  }

  private async ensurePostExists(postId: number): Promise<void> {
    const post = await this.postsRepository.findById(postId);

    if (!post) {
      throw new PostNotFoundException(postId);
    }
  }

  private async ensureLegacyVersion(
    postId: number,
  ): Promise<PostContentVersionEntity | null> {
    const post = await this.postsRepository.findById(postId);

    if (!post) {
      throw new PostNotFoundException(postId);
    }

    const hasLegacyContent =
      typeof post.generatedText === 'string' && post.generatedText.trim() !== '';

    if (!hasLegacyContent) {
      return null;
    }

    return this.dataSource.transaction(async (manager) => {
      const versionsRepository = manager.getRepository(PostContentVersionEntity);
      const existingActive = await versionsRepository.findOne({
        where: { postId, isActive: true },
      });

      if (existingActive) {
        return existingActive;
      }

      const score = this.buildLegacyScore(post);
      const version = versionsRepository.create({
        postId,
        textContent: post.generatedText?.trim() ?? '',
        imagePrompt: post.imagePrompt ?? null,
        score,
        scorerSuggestions: post.scorerImprovement ?? null,
        createdBy: this.mapLegacyCreatedBy(post.createdBy),
        isActive: true,
        createdAt: post.updatedAt ?? post.createdAt,
      });

      return versionsRepository.save(version);
    });
  }

  private mapLegacyCreatedBy(value: string): PostContentVersionCreatedBy {
    if (
      value === PostContentVersionCreatedBy.AUTOMATED ||
      value === PostContentVersionCreatedBy.MANUAL_REGENERATION ||
      value === PostContentVersionCreatedBy.SCORER_IMPROVEMENT
    ) {
      return value;
    }

    return PostContentVersionCreatedBy.AUTOMATED;
  }

  private buildLegacyScore(post: {
    scorerScore: number | null;
    scorerRecommendation: string | null;
    scorerDimensions: JsonObject | null;
    scorerReasoning: string | null;
    suggestedForGroups: boolean;
  }): JsonObject | null {
    const hasScoreData =
      post.scorerScore !== null ||
      post.scorerRecommendation !== null ||
      post.scorerDimensions !== null ||
      post.scorerReasoning !== null ||
      post.suggestedForGroups;

    if (!hasScoreData) {
      return null;
    }

    const score: JsonObject = {
      suggestedForGroups: post.suggestedForGroups,
    };

    if (post.scorerScore !== null) {
      score.value = post.scorerScore;
    }

    if (post.scorerRecommendation !== null) {
      score.recommendation = post.scorerRecommendation;
    }

    if (post.scorerDimensions !== null) {
      score.dimensions = post.scorerDimensions;
    }

    if (post.scorerReasoning !== null) {
      score.reasoning = post.scorerReasoning;
    }

    return score;
  }
}
