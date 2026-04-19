import {
  BadGatewayException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NOTIFICATION_CHANNEL_TOKEN } from '@facebook-automation/shared';
import type { INotificationChannel } from '@facebook-automation/shared';
import { NotificationLevel } from '@facebook-automation/shared';
import { DataSource, In, QueryFailedError, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { BudgetService } from '../budget/budget.service';
import type { TopicReviewConfig } from '../../config/topic-review.config';
import { PostEntity } from '../posts/entities/post.entity';
import { TopicCategoriesRepository } from '../topic-categories/topic-categories.repository';
import { ContentGeneratorTriggerError } from '../content-generator-trigger/errors/content-generator-trigger.error';
import type {
  IContentGeneratorClient,
  TriggerFromSuggestionPayload,
} from '../content-generator-trigger/interfaces/content-generator-client.interface';
import { CONTENT_GENERATOR_CLIENT_TOKEN } from '../content-generator-trigger/interfaces/content-generator-client.tokens';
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

interface TopicReviewTraceContext {
  workflowRunId?: number;
  jobRunId?: string;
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
    @InjectRepository(PostEntity)
    private readonly postsRepository: Repository<PostEntity>,
    @Inject(TOPIC_REVIEWER_TOKEN)
    private readonly topicReviewer: ITopicReviewer,
    @Inject(CONTENT_GENERATOR_CLIENT_TOKEN)
    private readonly contentGeneratorClient: IContentGeneratorClient,
    @Inject(NOTIFICATION_CHANNEL_TOKEN)
    private readonly notificationChannel: INotificationChannel,
    @Optional()
    private readonly budgetService?: BudgetService,
  ) {}

  async runReviewForCategory(
    categoryId: string,
    traceContextOrWorkflowRunId?: TopicReviewTraceContext | number,
  ): Promise<RunReviewResult> {
    const traceContext =
      typeof traceContextOrWorkflowRunId === 'number'
        ? { workflowRunId: traceContextOrWorkflowRunId }
        : traceContextOrWorkflowRunId;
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
    const reviewResult =
      traceContext?.jobRunId !== undefined && this.budgetService !== undefined
        ? await this.budgetService.track(
            {
              provider: 'anthropic',
              operation: 'review_topics',
              jobName: 'topic-reviewer',
              jobRunId: traceContext.jobRunId,
            },
            async () => {
              const result = await this.topicReviewer.reviewTopics(reviewInput);

              return {
                result,
                usage: {
                  costUsd: result.usage.estimatedCostUsd,
                  tokensInput: result.usage.inputTokens,
                  tokensOutput: result.usage.outputTokens,
                  webSearchCount: result.usage.webSearchCount,
                },
              };
            },
          )
        : await this.topicReviewer.reviewTopics(reviewInput);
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
              traceContext,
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
    const suggestion = await this.flipToApproved(id, actor);
    const payload = this.buildTriggerPayload(suggestion);

    try {
      await this.contentGeneratorClient.triggerFromSuggestion(payload);
    } catch (error) {
      await this.revertApproval(
        suggestion.id,
        this.formatTriggerError(error),
      );

      throw new BadGatewayException(
        'Не вдалося запустити генерацію контенту',
        {
          cause: error instanceof Error ? error : new Error(String(error)),
        },
      );
    }

    return suggestion;
  }

  async retryGeneration(id: string, _actor: string): Promise<TopicSuggestion> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    let suggestion: TopicSuggestion;

    try {
      const repository = queryRunner.manager.getRepository(TopicSuggestion);
      const existing = await repository.findOne({
        where: { id },
        relations: { category: true },
      });

      if (!existing) {
        throw new NotFoundException(`Topic suggestion with id "${id}" was not found`);
      }

      if (
        existing.status !== TopicSuggestionStatus.APPROVED ||
        existing.lastGenerationError === null
      ) {
        throw new ConflictException('No failed generation to retry');
      }

      existing.generationAttemptCount += 1;
      existing.lastGenerationError = null;
      suggestion = await repository.save(existing);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    const payload = this.buildTriggerPayload(suggestion);

    try {
      await this.contentGeneratorClient.triggerFromSuggestion(payload);
    } catch (error) {
      await this.recordGenerationError(
        suggestion.id,
        this.formatTriggerError(error),
      );

      throw new BadGatewayException(
        'Не вдалося перезапустити генерацію контенту',
        {
          cause: error instanceof Error ? error : new Error(String(error)),
        },
      );
    }

    return suggestion;
  }

  async markGenerated(
    id: string,
    postId: number,
  ): Promise<TopicSuggestion> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const repository = queryRunner.manager.getRepository(TopicSuggestion);
      const suggestion = await repository.findOne({
        where: { id },
        relations: { category: true },
      });

      if (!suggestion) {
        throw new NotFoundException(`Topic suggestion with id "${id}" was not found`);
      }

      if (suggestion.status === TopicSuggestionStatus.GENERATED) {
        this.logger.warn(
          `markGenerated called on already-generated suggestion ${id} (idempotent no-op)`,
        );
        await queryRunner.commitTransaction();
        return suggestion;
      }

      if (suggestion.status !== TopicSuggestionStatus.APPROVED) {
        throw new ConflictException(
          `Suggestion must be in approved to mark as generated (current: ${suggestion.status})`,
        );
      }

      const postExists = await this.postsRepository
        .createQueryBuilder('post')
        .where('post.id = :id', { id: postId })
        .getCount();

      if (postExists === 0) {
        throw new NotFoundException('Post not found');
      }

      suggestion.status = TopicSuggestionStatus.GENERATED;
      suggestion.generatedPostId = postId;

      const saved = await repository.save(suggestion);

      await queryRunner.commitTransaction();

      return saved;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async markGenerationFailed(
    id: string,
    errorMessage: string,
    failedStage?: string,
  ): Promise<TopicSuggestion> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    let saved: TopicSuggestion;
    let titleForNotification: string;

    try {
      const repository = queryRunner.manager.getRepository(TopicSuggestion);
      const suggestion = await repository.findOne({
        where: { id },
        relations: { category: true },
      });

      if (!suggestion) {
        throw new NotFoundException(`Topic suggestion with id "${id}" was not found`);
      }

      if (suggestion.status === TopicSuggestionStatus.GENERATED) {
        throw new ConflictException(
          'Cannot mark generation as failed on an already-generated suggestion',
        );
      }

      if (suggestion.status !== TopicSuggestionStatus.APPROVED) {
        throw new ConflictException(
          `Suggestion must be in approved to mark generation as failed (current: ${suggestion.status})`,
        );
      }

      suggestion.lastGenerationError = this.composeErrorMessage(
        errorMessage,
        failedStage,
      );
      saved = await repository.save(suggestion);
      titleForNotification = suggestion.titleUk;

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    await this.sendGenerationFailedNotification(
      titleForNotification,
      errorMessage,
      failedStage,
    );

    return saved;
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

  private async flipToApproved(
    id: string,
    actor: string,
  ): Promise<TopicSuggestion> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const repository = queryRunner.manager.getRepository(TopicSuggestion);
      const suggestion = await repository.findOne({
        where: { id },
        relations: { category: true },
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
      suggestion.generationAttemptCount += 1;
      suggestion.lastGenerationError = null;

      const saved = await repository.save(suggestion);

      await queryRunner.commitTransaction();

      return saved;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async revertApproval(
    id: string,
    errorMessage: string,
  ): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const repository = queryRunner.manager.getRepository(TopicSuggestion);
      const suggestion = await repository.findOne({
        where: { id },
        relations: { category: true },
      });

      if (!suggestion) {
        await queryRunner.commitTransaction();
        return;
      }

      suggestion.status = TopicSuggestionStatus.PENDING_APPROVAL;
      suggestion.approvedAt = null;
      suggestion.approvedBy = null;
      suggestion.lastGenerationError = errorMessage;

      await repository.save(suggestion);
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Failed to revert approval for suggestion ${id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  private async recordGenerationError(
    id: string,
    errorMessage: string,
  ): Promise<void> {
    try {
      await this.dataSource
        .createQueryBuilder()
        .update(TopicSuggestion)
        .set({
          lastGenerationError: errorMessage,
          updatedAt: () => 'NOW()',
        })
        .where('id = :id', { id })
        .execute();
    } catch (error) {
      this.logger.error(
        `Failed to record generation error for suggestion ${id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private buildTriggerPayload(
    suggestion: TopicSuggestion,
  ): TriggerFromSuggestionPayload {
    const category = suggestion.category;
    const promptHints = category?.promptHints ?? undefined;

    return {
      source: 'topic_suggestion',
      suggestionId: suggestion.id,
      titleUk: suggestion.titleUk,
      summaryUk: suggestion.summaryUk,
      sources: suggestion.sources.map((source) => ({
        url: source.url,
        title: source.title,
        ...(source.publishedAt !== undefined
          ? { publishedAt: source.publishedAt }
          : {}),
      })),
      categorySlug: category?.slug ?? '',
      categoryNameUk: category?.nameUk ?? '',
      ...(promptHints !== undefined ? { promptHints } : {}),
    };
  }

  private formatTriggerError(error: unknown): string {
    if (error instanceof ContentGeneratorTriggerError) {
      const suffix =
        error.statusCode !== null ? ` (HTTP ${error.statusCode})` : '';
      return `${error.message}${suffix}`;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return String(error);
  }

  private composeErrorMessage(
    errorMessage: string,
    failedStage?: string,
  ): string {
    if (failedStage !== undefined && failedStage.trim() !== '') {
      return `[${failedStage.trim()}] ${errorMessage}`;
    }

    return errorMessage;
  }

  private async sendGenerationFailedNotification(
    titleUk: string,
    errorMessage: string,
    failedStage?: string,
  ): Promise<void> {
    const message = [
      '⚠️ Генерація контенту з теми провалена',
      `Тема: ${titleUk}`,
      `Етап: ${failedStage ?? 'unknown'}`,
      `Помилка: ${errorMessage}`,
    ].join('\n');

    try {
      await this.notificationChannel.send(NotificationLevel.ERROR, message);
    } catch (error) {
      this.logger.error(
        `Failed to send generation-failed notification: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private buildTopicSuggestionPayload(
    categoryId: string,
    expiresAt: Date,
    suggestion: ReviewedSuggestion,
    traceContext?: TopicReviewTraceContext,
  ): Partial<TopicSuggestion> {
    return {
      categoryId,
      titleUk: suggestion.titleUk,
      summaryUk: suggestion.summaryUk,
      sources: suggestion.sources,
      aiReasoning: suggestion.reasoning ?? null,
      status: TopicSuggestionStatus.PENDING_APPROVAL,
      expiresAt,
      workflowRunId: traceContext?.workflowRunId ?? null,
      jobRunId: traceContext?.jobRunId ?? null,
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
