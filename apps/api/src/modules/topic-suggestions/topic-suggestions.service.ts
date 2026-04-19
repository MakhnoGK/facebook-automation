import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, In, QueryFailedError } from 'typeorm';
import type { TopicReviewConfig } from '../../config/topic-review.config';
import { TopicCategoriesRepository } from '../topic-categories/topic-categories.repository';
import { ExpireStaleSuggestionsResponseDto } from './dto/expire-stale-suggestions-response.dto';
import {
  BulkRejectSuggestionSkipDto,
  BulkRejectSuggestionsResponseDto,
} from './dto/bulk-reject-suggestions.dto';
import { ListSuggestionsDto } from './dto/list-suggestions.dto';
import { TopicSuggestion, TopicSuggestionStatus } from './entities/topic-suggestion.entity';
import type {
  ITopicReviewer,
  ReviewedSuggestion,
  ReviewTopicsInput,
  ReviewTopicsResult,
} from './interfaces/topic-reviewer.interface';
import { TOPIC_REVIEWER_TOKEN } from './interfaces/topic-reviewer.tokens';
import { TopicSuggestionsRepository } from './topic-suggestions.repository';

export interface RunReviewResult {
  categoryId: string;
  categorySlug: string;
  createdCount: number;
  skippedCount: number;
  usage: ReviewTopicsResult['usage'];
  suggestionIds: string[];
}

@Injectable()
export class TopicSuggestionsService {
  private readonly logger = new Logger(TopicSuggestionsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService<
      {
        topicReview: TopicReviewConfig;
      },
      true
    >,
    private readonly topicCategoriesRepository: TopicCategoriesRepository,
    private readonly topicSuggestionsRepository: TopicSuggestionsRepository,
    @Inject(TOPIC_REVIEWER_TOKEN)
    private readonly topicReviewer: ITopicReviewer,
  ) {}

  async runReviewForCategory(
    categoryId: string,
    workflowRunId?: number,
  ): Promise<RunReviewResult> {
    const category = await this.topicCategoriesRepository.findById(categoryId);

    if (!category || !category.enabled) {
      throw new NotFoundException(
        `Enabled topic category with id "${categoryId}" was not found`,
      );
    }

    const recentTitlesUk = await this.topicSuggestionsRepository.findRecentTitles(14);
    const topicReviewConfig = this.configService.get('topicReview', {
      infer: true,
    });
    const reviewInput: ReviewTopicsInput = {
      categorySlug: category.slug,
      categoryNameUk: category.nameUk,
      suggestionsCount: category.suggestionsPerRun,
      recentTitlesUk,
      lookbackHours: topicReviewConfig.lookbackHours,
      ...(category.description !== null
        ? { categoryDescription: category.description }
        : {}),
      ...(category.promptHints !== null
        ? { promptHints: category.promptHints }
        : {}),
    };
    const reviewResult = await this.topicReviewer.reviewTopics(reviewInput);
    const queryRunner = this.dataSource.createQueryRunner();
    const suggestionIds: string[] = [];
    let createdCount = 0;
    let skippedCount = 0;

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const topicSuggestionRepository =
        queryRunner.manager.getRepository(TopicSuggestion);
      const expiresAt = new Date(
        Date.now() + topicReviewConfig.suggestionTtlHours * 60 * 60 * 1000,
      );

      for (const suggestion of reviewResult.suggestions) {
        await queryRunner.query('SAVEPOINT topic_suggestion_insert');

        try {
          const topicSuggestion = topicSuggestionRepository.create(
            this.buildTopicSuggestionPayload(
              category.id,
              expiresAt,
              suggestion,
              workflowRunId,
            ),
          );
          const savedSuggestion = await topicSuggestionRepository.save(
            topicSuggestion,
          );

          createdCount += 1;
          suggestionIds.push(savedSuggestion.id);
          await queryRunner.query('RELEASE SAVEPOINT topic_suggestion_insert');
        } catch (error) {
          if (isUniqueViolation(error)) {
            skippedCount += 1;
            this.logger.warn(
              `Skipping duplicate topic suggestion "${suggestion.titleUk}" for category "${category.slug}"`,
            );
            await queryRunner.query(
              'ROLLBACK TO SAVEPOINT topic_suggestion_insert',
            );
            await queryRunner.query(
              'RELEASE SAVEPOINT topic_suggestion_insert',
            );
            continue;
          }

          throw error;
        }
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    return {
      categoryId: category.id,
      categorySlug: category.slug,
      createdCount,
      skippedCount,
      usage: reviewResult.usage,
      suggestionIds,
    };
  }

  async findOne(id: string): Promise<TopicSuggestion> {
    const suggestion = await this.topicSuggestionsRepository.findById(id);

    if (!suggestion) {
      throw new NotFoundException(`Topic suggestion with id "${id}" was not found`);
    }

    return suggestion;
  }

  async findAll(
    filters: ListSuggestionsDto,
  ): Promise<{
    items: TopicSuggestion[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    return this.topicSuggestionsRepository.findAll(filters);
  }

  async approve(id: string, actor: string): Promise<TopicSuggestion> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const repository = queryRunner.manager.getRepository(TopicSuggestion);
      const suggestion = await repository.findOne({
        where: { id },
        relations: {
          category: true,
        },
      });

      if (!suggestion) {
        throw new NotFoundException(`Topic suggestion with id "${id}" was not found`);
      }

      this.ensurePendingStatus(suggestion, 'approve');

      if (suggestion.expiresAt <= new Date()) {
        throw new ConflictException('Suggestion has already expired');
      }

      suggestion.status = TopicSuggestionStatus.APPROVED;
      suggestion.approvedAt = new Date();
      suggestion.approvedBy = actor;

      const savedSuggestion = await repository.save(suggestion);

      await queryRunner.commitTransaction();

      return savedSuggestion;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async reject(
    id: string,
    actor: string,
    reason?: string,
  ): Promise<TopicSuggestion> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const repository = queryRunner.manager.getRepository(TopicSuggestion);
      const suggestion = await repository.findOne({
        where: { id },
        relations: {
          category: true,
        },
      });

      if (!suggestion) {
        throw new NotFoundException(`Topic suggestion with id "${id}" was not found`);
      }

      this.ensurePendingStatus(suggestion, 'reject');

      suggestion.status = TopicSuggestionStatus.REJECTED;
      suggestion.rejectionReason = reason ?? null;
      suggestion.rejectedBy = actor;
      suggestion.rejectedAt = new Date();

      const savedSuggestion = await repository.save(suggestion);

      await queryRunner.commitTransaction();

      return savedSuggestion;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async bulkReject(
    ids: string[],
    actor: string,
    reason?: string,
  ): Promise<BulkRejectSuggestionsResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const repository = queryRunner.manager.getRepository(TopicSuggestion);
      const suggestions = await repository.find({
        where: {
          id: In(ids),
        },
        relations: {
          category: true,
        },
      });
      const suggestionsById = new Map(
        suggestions.map((suggestion) => [suggestion.id, suggestion]),
      );
      const skipped: BulkRejectSuggestionSkipDto[] = [];
      const toReject: TopicSuggestion[] = [];
      const rejectedAt = new Date();

      for (const id of ids) {
        const suggestion = suggestionsById.get(id);

        if (!suggestion) {
          skipped.push({
            id,
            reason: 'Suggestion was not found',
          });
          continue;
        }

        if (suggestion.status !== TopicSuggestionStatus.PENDING_APPROVAL) {
          skipped.push({
            id,
            reason: `Suggestion must be in pending_approval to reject (current: ${suggestion.status})`,
          });
          continue;
        }

        suggestion.status = TopicSuggestionStatus.REJECTED;
        suggestion.rejectionReason = reason ?? null;
        suggestion.rejectedBy = actor;
        suggestion.rejectedAt = rejectedAt;
        toReject.push(suggestion);
      }

      if (toReject.length > 0) {
        await repository.save(toReject);
      }

      await queryRunner.commitTransaction();

      return {
        rejectedCount: toReject.length,
        skipped,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async expireStaleSuggestions(): Promise<ExpireStaleSuggestionsResponseDto> {
    const result = await this.dataSource
      .createQueryBuilder()
      .update(TopicSuggestion)
      .set({
        status: TopicSuggestionStatus.EXPIRED,
        rejectedBy: 'system',
        rejectedAt: () => 'NOW()',
        rejectionReason: 'Auto-expired after TTL',
        updatedAt: () => 'NOW()',
      })
      .where('status = :status', {
        status: TopicSuggestionStatus.PENDING_APPROVAL,
      })
      .andWhere('expires_at < NOW()')
      .execute();

    const expiredCount = result.affected ?? 0;

    if (expiredCount > 0) {
      this.logger.log(`Expired ${expiredCount} stale topic suggestions`);
    } else {
      this.logger.debug('No stale topic suggestions to expire');
    }

    return { expiredCount };
  }

  private buildTopicSuggestionPayload(
    categoryId: string,
    expiresAt: Date,
    suggestion: ReviewedSuggestion,
    workflowRunId?: number,
  ): Partial<TopicSuggestion> {
    return {
      categoryId,
      titleUk: suggestion.titleUk,
      summaryUk: suggestion.summaryUk,
      sources: suggestion.sources,
      aiReasoning: suggestion.reasoning ?? null,
      status: TopicSuggestionStatus.PENDING_APPROVAL,
      expiresAt,
      workflowRunId: workflowRunId ?? null,
    };
  }

  private ensurePendingStatus(
    suggestion: TopicSuggestion,
    action: 'approve' | 'reject',
  ): void {
    if (suggestion.status !== TopicSuggestionStatus.PENDING_APPROVAL) {
      throw new ConflictException(
        `Suggestion must be in pending_approval to ${action}`,
      );
    }
  }
}

const isUniqueViolation = (
  error: unknown,
): error is QueryFailedError =>
  error instanceof QueryFailedError &&
  hasErrorCode(error.driverError) &&
  error.driverError.code === '23505';

const hasErrorCode = (value: unknown): value is { code: string } =>
  typeof value === 'object' &&
  value !== null &&
  'code' in value &&
  typeof value.code === 'string';
