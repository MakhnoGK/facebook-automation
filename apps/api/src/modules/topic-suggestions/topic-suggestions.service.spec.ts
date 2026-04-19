import { Logger, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { QueryFailedError } from 'typeorm';
import type { DataSource } from 'typeorm';
import type { TopicReviewConfig } from '../../config/topic-review.config';
import type { TopicCategory } from '../topic-categories/entities/topic-category.entity';
import type { TopicCategoriesRepository } from '../topic-categories/topic-categories.repository';
import {
  TopicSuggestion,
  TopicSuggestionStatus,
} from './entities/topic-suggestion.entity';
import type {
  ITopicReviewer,
  ReviewTopicsResult,
} from './interfaces/topic-reviewer.interface';
import type { TopicSuggestionsRepository } from './topic-suggestions.repository';
import { TopicSuggestionsService } from './topic-suggestions.service';

type TopicReviewConfigServiceMock = {
  get: jest.Mock<TopicReviewConfig, [string, { infer: true }]>;
};

type TopicCategoriesRepositoryMock = {
  findById: jest.Mock<Promise<TopicCategory | null>, [string]>;
};

type TopicSuggestionsRepositoryMock = {
  findById: jest.Mock<Promise<TopicSuggestion | null>, [string]>;
  findAll: jest.Mock<
    Promise<{ items: TopicSuggestion[]; total: number }>,
    [unknown]
  >;
  findRecentTitles: jest.Mock<Promise<string[]>, [number]>;
};

type TopicReviewerMock = {
  reviewTopics: jest.Mock<Promise<ReviewTopicsResult>, [unknown]>;
};

type TopicSuggestionPersistenceRepositoryMock = {
  create: jest.Mock<TopicSuggestion, [Partial<TopicSuggestion>]>;
  save: jest.Mock<Promise<TopicSuggestion>, [TopicSuggestion]>;
};

type QueryRunnerMock = {
  connect: jest.Mock<Promise<void>, []>;
  startTransaction: jest.Mock<Promise<void>, []>;
  commitTransaction: jest.Mock<Promise<void>, []>;
  rollbackTransaction: jest.Mock<Promise<void>, []>;
  release: jest.Mock<Promise<void>, []>;
  query: jest.Mock<Promise<void>, [string]>;
  manager: {
    getRepository: jest.Mock<TopicSuggestionPersistenceRepositoryMock, [typeof TopicSuggestion]>;
  };
};

type ExpireSuggestionsQueryBuilderMock = {
  update: jest.Mock<ExpireSuggestionsQueryBuilderMock, [typeof TopicSuggestion]>;
  set: jest.Mock<ExpireSuggestionsQueryBuilderMock, [Record<string, unknown>]>;
  where: jest.Mock<
    ExpireSuggestionsQueryBuilderMock,
    [string, Record<string, unknown>]
  >;
  andWhere: jest.Mock<ExpireSuggestionsQueryBuilderMock, [string]>;
  execute: jest.Mock<Promise<{ affected?: number }>, []>;
};

const buildTopicCategory = (
  overrides: Partial<TopicCategory> = {},
): TopicCategory => ({
  id: 'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
  slug: 'physics',
  nameUk: 'Фізика',
  description: 'Опис категорії',
  promptHints: 'Підказки',
  enabled: true,
  suggestionsPerRun: 4,
  createdAt: new Date('2026-04-19T08:00:00.000Z'),
  updatedAt: new Date('2026-04-19T08:00:00.000Z'),
  deletedAt: null,
  suggestions: [],
  ...overrides,
});

const buildTopicSuggestion = (
  overrides: Partial<TopicSuggestion> = {},
): TopicSuggestion => ({
  id: '9d8adf20-c3d8-4038-ad40-45fe4b58d5cd',
  categoryId: 'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
  category: buildTopicCategory(),
  titleUk: 'Тестова тема',
  summaryUk: 'Опис теми',
  sources: [{ url: 'https://example.com', title: 'Source' }],
  aiReasoning: 'Why it matters',
  status: TopicSuggestionStatus.PENDING_APPROVAL,
  rejectionReason: null,
  rejectedBy: null,
  generatedPostId: null,
  generatedPost: null,
  embedding: null,
  expiresAt: new Date('2026-04-21T08:00:00.000Z'),
  workflowRunId: null,
  workflowRun: null,
  createdAt: new Date('2026-04-19T08:00:00.000Z'),
  updatedAt: new Date('2026-04-19T08:00:00.000Z'),
  ...overrides,
});

const buildReviewResult = (
  count = 2,
): ReviewTopicsResult => ({
  suggestions: Array.from({ length: count }, (_, index) => ({
    titleUk: `Тема ${index + 1}`,
    summaryUk: `Опис ${index + 1}`,
    sources: [
      {
        url: `https://example.com/${index + 1}`,
        title: `Source ${index + 1}`,
      },
    ],
    reasoning: `Reason ${index + 1}`,
  })),
  usage: {
    inputTokens: 100,
    outputTokens: 50,
    webSearchCount: 2,
    estimatedCostUsd: 0.02,
  },
});

describe('TopicSuggestionsService', () => {
  let service: TopicSuggestionsService;
  let configService: TopicReviewConfigServiceMock;
  let topicCategoriesRepository: TopicCategoriesRepositoryMock;
  let topicSuggestionsRepository: TopicSuggestionsRepositoryMock;
  let topicReviewer: TopicReviewerMock;
  let topicSuggestionPersistenceRepository: TopicSuggestionPersistenceRepositoryMock;
  let queryRunner: QueryRunnerMock;
  let expireSuggestionsQueryBuilder: ExpireSuggestionsQueryBuilderMock;
  let dataSource: DataSource;

  beforeEach(() => {
    configService = {
      get: jest.fn((_key: string, _options: { infer: true }) => ({
        webSearchEnabled: true,
        lookbackHours: 48,
        suggestionTtlHours: 48,
        cronExpression: '0 6 * * *',
        cronEnabled: true,
      })),
    };
    topicCategoriesRepository = {
      findById: jest.fn(),
    };
    topicSuggestionsRepository = {
      findById: jest.fn(),
      findAll: jest.fn(),
      findRecentTitles: jest.fn(),
    };
    topicReviewer = {
      reviewTopics: jest.fn(),
    };
    topicSuggestionPersistenceRepository = {
      create: jest.fn((payload: Partial<TopicSuggestion>) =>
        buildTopicSuggestion(payload),
      ),
      save: jest.fn((suggestion: TopicSuggestion) => Promise.resolve(suggestion)),
    };
    queryRunner = {
      connect: jest.fn(() => Promise.resolve()),
      startTransaction: jest.fn(() => Promise.resolve()),
      commitTransaction: jest.fn(() => Promise.resolve()),
      rollbackTransaction: jest.fn(() => Promise.resolve()),
      release: jest.fn(() => Promise.resolve()),
      query: jest.fn((_sql: string) => Promise.resolve()),
      manager: {
        getRepository: jest.fn(
          (_entity: typeof TopicSuggestion) => topicSuggestionPersistenceRepository,
        ),
      },
    };
    expireSuggestionsQueryBuilder = {
      update: jest.fn<ExpireSuggestionsQueryBuilderMock, [typeof TopicSuggestion]>(
        (_entity: typeof TopicSuggestion) => expireSuggestionsQueryBuilder,
      ),
      set: jest.fn<ExpireSuggestionsQueryBuilderMock, [Record<string, unknown>]>(
        (_payload: Record<string, unknown>) => expireSuggestionsQueryBuilder,
      ),
      where: jest.fn<
        ExpireSuggestionsQueryBuilderMock,
        [string, Record<string, unknown>]
      >(
        (_condition: string, _params: Record<string, unknown>) =>
          expireSuggestionsQueryBuilder,
      ),
      andWhere: jest.fn<ExpireSuggestionsQueryBuilderMock, [string]>(
        (_condition: string) => expireSuggestionsQueryBuilder,
      ),
      execute: jest.fn(() => Promise.resolve({ affected: 0 })),
    };
    dataSource = {
      createQueryRunner: jest.fn(() => queryRunner),
      createQueryBuilder: jest.fn(() => expireSuggestionsQueryBuilder),
    } as unknown as DataSource;

    service = new TopicSuggestionsService(
      dataSource,
      configService as unknown as ConfigService<
        {
          topicReview: TopicReviewConfig;
        },
        true
      >,
      topicCategoriesRepository as unknown as TopicCategoriesRepository,
      topicSuggestionsRepository as unknown as TopicSuggestionsRepository,
      topicReviewer as unknown as ITopicReviewer,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('runs review, saves returned suggestions, and returns counts', async () => {
    topicCategoriesRepository.findById.mockResolvedValueOnce(buildTopicCategory());
    topicSuggestionsRepository.findRecentTitles.mockResolvedValueOnce([
      'Стара тема',
    ]);
    topicReviewer.reviewTopics.mockResolvedValueOnce(buildReviewResult(2));

    const result = await service.runReviewForCategory(
      'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
    );

    expect(topicReviewer.reviewTopics).toHaveBeenCalledWith(
      expect.objectContaining({
        categorySlug: 'physics',
        suggestionsCount: 4,
      }),
    );
    expect(topicSuggestionPersistenceRepository.save).toHaveBeenCalledTimes(2);
    expect(result.createdCount).toBe(2);
    expect(result.skippedCount).toBe(0);
    expect(result.suggestionIds).toHaveLength(2);
  });

  it('passes recent titles from repository to reviewer', async () => {
    topicCategoriesRepository.findById.mockResolvedValueOnce(buildTopicCategory());
    topicSuggestionsRepository.findRecentTitles.mockResolvedValueOnce([
      'Тема 1',
      'Тема 2',
    ]);
    topicReviewer.reviewTopics.mockResolvedValueOnce(buildReviewResult(1));

    await service.runReviewForCategory('cf0dca96-9b93-4735-b68c-dd0e4ce58567');

    expect(topicSuggestionsRepository.findRecentTitles).toHaveBeenCalledWith(14);
    expect(topicReviewer.reviewTopics).toHaveBeenCalledWith(
      expect.objectContaining({
        recentTitlesUk: ['Тема 1', 'Тема 2'],
      }),
    );
  });

  it('populates expiresAt from ttl config', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-04-19T08:00:00.000Z'));
    topicCategoriesRepository.findById.mockResolvedValueOnce(buildTopicCategory());
    topicSuggestionsRepository.findRecentTitles.mockResolvedValueOnce([]);
    topicReviewer.reviewTopics.mockResolvedValueOnce(buildReviewResult(1));

    await service.runReviewForCategory('cf0dca96-9b93-4735-b68c-dd0e4ce58567');

    expect(topicSuggestionPersistenceRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        expiresAt: new Date('2026-04-21T08:00:00.000Z'),
      }),
    );
  });

  it('throws NotFoundException when category is missing', async () => {
    topicCategoriesRepository.findById.mockResolvedValueOnce(null);

    await expect(
      service.runReviewForCategory('cf0dca96-9b93-4735-b68c-dd0e4ce58567'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws NotFoundException when category is disabled', async () => {
    topicCategoriesRepository.findById.mockResolvedValueOnce(
      buildTopicCategory({ enabled: false }),
    );

    await expect(
      service.runReviewForCategory('cf0dca96-9b93-4735-b68c-dd0e4ce58567'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('skips duplicate suggestions and continues saving the rest', async () => {
    topicCategoriesRepository.findById.mockResolvedValueOnce(buildTopicCategory());
    topicSuggestionsRepository.findRecentTitles.mockResolvedValueOnce([]);
    topicReviewer.reviewTopics.mockResolvedValueOnce(buildReviewResult(2));

    topicSuggestionPersistenceRepository.save
      .mockRejectedValueOnce(
        new QueryFailedError(
          'INSERT',
          [],
          Object.assign(new Error('duplicate'), { code: '23505' }),
        ),
      )
      .mockResolvedValueOnce(
        buildTopicSuggestion({ id: 'fbb5e2b1-f10d-4ea0-bfdc-92b7adb58b87' }),
      );

    const result = await service.runReviewForCategory(
      'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
    );

    expect(result.createdCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(result.suggestionIds).toEqual([
      'fbb5e2b1-f10d-4ea0-bfdc-92b7adb58b87',
    ]);
    expect(queryRunner.query).toHaveBeenCalledWith(
      'ROLLBACK TO SAVEPOINT topic_suggestion_insert',
    );
  });

  it('passes workflowRunId to saved suggestions when provided', async () => {
    topicCategoriesRepository.findById.mockResolvedValueOnce(buildTopicCategory());
    topicSuggestionsRepository.findRecentTitles.mockResolvedValueOnce([]);
    topicReviewer.reviewTopics.mockResolvedValueOnce(buildReviewResult(1));

    await service.runReviewForCategory(
      'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
      42,
    );

    expect(topicSuggestionPersistenceRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        workflowRunId: 42,
      }),
    );
  });

  it('saves null workflowRunId when not provided', async () => {
    topicCategoriesRepository.findById.mockResolvedValueOnce(buildTopicCategory());
    topicSuggestionsRepository.findRecentTitles.mockResolvedValueOnce([]);
    topicReviewer.reviewTopics.mockResolvedValueOnce(buildReviewResult(1));

    await service.runReviewForCategory('cf0dca96-9b93-4735-b68c-dd0e4ce58567');

    expect(topicSuggestionPersistenceRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        workflowRunId: null,
      }),
    );
  });

  it('expires stale pending suggestions and returns affected count', async () => {
    const loggerLogSpy = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);

    expireSuggestionsQueryBuilder.execute.mockResolvedValueOnce({
      affected: 3,
    });

    const result = await service.expireStaleSuggestions();

    expect(expireSuggestionsQueryBuilder.update).toHaveBeenCalledWith(
      TopicSuggestion,
    );
    expect(expireSuggestionsQueryBuilder.set).toHaveBeenCalledWith({
      status: TopicSuggestionStatus.EXPIRED,
      rejectedBy: 'system',
      rejectionReason: 'Auto-expired after TTL',
      updatedAt: expect.any(Function),
    });
    expect(expireSuggestionsQueryBuilder.where).toHaveBeenCalledWith(
      'status = :status',
      {
        status: TopicSuggestionStatus.PENDING_APPROVAL,
      },
    );
    expect(expireSuggestionsQueryBuilder.andWhere).toHaveBeenCalledWith(
      'expires_at < NOW()',
    );
    expect(result).toEqual({ expiredCount: 3 });
    expect(loggerLogSpy).toHaveBeenCalledWith(
      'Expired 3 stale topic suggestions',
    );
  });

  it('returns zero when no stale suggestions match', async () => {
    const loggerDebugSpy = jest
      .spyOn(Logger.prototype, 'debug')
      .mockImplementation(() => undefined);
    const loggerLogSpy = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);

    expireSuggestionsQueryBuilder.execute.mockResolvedValueOnce({
      affected: 0,
    });

    const result = await service.expireStaleSuggestions();

    expect(result).toEqual({ expiredCount: 0 });
    expect(loggerDebugSpy).toHaveBeenCalledWith(
      'No stale topic suggestions to expire',
    );
    expect(loggerLogSpy).not.toHaveBeenCalled();
  });
});
