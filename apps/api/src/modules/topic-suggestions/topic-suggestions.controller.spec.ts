import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { TopicSuggestionStatus } from './entities/topic-suggestion.entity';
import type { ApproveSuggestionDto } from './dto/approve-suggestion.dto';
import type { RejectSuggestionDto } from './dto/reject-suggestion.dto';
import type { TopicSuggestion } from './entities/topic-suggestion.entity';
import { TopicSuggestionsController } from './topic-suggestions.controller';
import { TopicSuggestionsService } from './topic-suggestions.service';

function buildSuggestion(overrides: Partial<TopicSuggestion> = {}): TopicSuggestion {
  return {
    id: '9d8adf20-c3d8-4038-ad40-45fe4b58d5cd',
    categoryId: 'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
    category: {
      id: 'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
      slug: 'physics',
      nameUk: 'Фізика',
      description: null,
      promptHints: null,
      enabled: true,
      suggestionsPerRun: 4,
      createdAt: new Date('2026-04-19T08:00:00.000Z'),
      updatedAt: new Date('2026-04-19T08:00:00.000Z'),
      deletedAt: null,
      suggestions: [],
    },
    titleUk: 'Тестова тема',
    summaryUk: 'Опис теми',
    sources: [{ url: 'https://example.com', title: 'Source' }],
    aiReasoning: 'Reason',
    status: TopicSuggestionStatus.PENDING_APPROVAL,
    rejectionReason: null,
    rejectedBy: null,
    rejectedAt: null,
    approvedBy: null,
    approvedAt: null,
    generatedPostId: null,
    generatedPost: null,
    lastGenerationError: null,
    generationAttemptCount: 0,
    embedding: null,
    expiresAt: new Date('2026-04-20T08:00:00.000Z'),
    workflowRunId: null,
    workflowRun: null,
    createdAt: new Date('2026-04-19T08:00:00.000Z'),
    updatedAt: new Date('2026-04-19T08:00:00.000Z'),
    ...overrides,
  };
}

describe('TopicSuggestionsController', () => {
  let controller: TopicSuggestionsController;
  let topicSuggestionsService: {
    approve: jest.Mock<Promise<TopicSuggestion>, [string, string]>;
    reject: jest.Mock<Promise<TopicSuggestion>, [string, string, string | undefined]>;
  };

  beforeEach(async () => {
    topicSuggestionsService = {
      approve: jest.fn(),
      reject: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TopicSuggestionsController],
      providers: [
        {
          provide: TopicSuggestionsService,
          useValue: topicSuggestionsService,
        },
        {
          provide: ApiKeyGuard,
          useValue: {
            canActivate: jest.fn(() => true),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(() => ({
              internalApiKey: 'test-key',
            })),
          },
        },
      ],
    }).compile();

    controller = module.get(TopicSuggestionsController);
  });

  it('returns the updated suggestion from approve endpoint', async () => {
    const approvedSuggestion = buildSuggestion({
      status: TopicSuggestionStatus.APPROVED,
      approvedBy: 'admin',
      approvedAt: new Date('2026-04-19T10:00:00.000Z'),
    });
    topicSuggestionsService.approve.mockResolvedValueOnce(approvedSuggestion);

    const result = await controller.approve(
      approvedSuggestion.id,
      {} as ApproveSuggestionDto,
    );

    expect(topicSuggestionsService.approve).toHaveBeenCalledWith(
      approvedSuggestion.id,
      'admin',
    );
    expect(result).toBe(approvedSuggestion);
  });

  it('passes the optional reason to reject endpoint', async () => {
    const rejectedSuggestion = buildSuggestion({
      status: TopicSuggestionStatus.REJECTED,
      rejectionReason: 'Неактуально',
      rejectedBy: 'admin',
    });
    topicSuggestionsService.reject.mockResolvedValueOnce(rejectedSuggestion);

    const result = await controller.reject(rejectedSuggestion.id, {
      reason: 'Неактуально',
    } satisfies RejectSuggestionDto);

    expect(topicSuggestionsService.reject).toHaveBeenCalledWith(
      rejectedSuggestion.id,
      'admin',
      'Неактуально',
    );
    expect(result).toBe(rejectedSuggestion);
  });

  it('applies the admin api key guard on the controller', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      TopicSuggestionsController,
    ) as Array<new (...args: never[]) => unknown>;

    expect(guards).toContain(ApiKeyGuard);
  });
});
