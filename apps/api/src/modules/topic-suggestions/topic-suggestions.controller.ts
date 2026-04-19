import {
  BadGatewayException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { InternalApiKeyGuard } from '../../common/guards/internal-api-key.guard';
import { ExpireStaleSuggestionsResponseDto } from './dto/expire-stale-suggestions-response.dto';
import { ApproveSuggestionDto } from './dto/approve-suggestion.dto';
import {
  BulkRejectSuggestionsDto,
  BulkRejectSuggestionsResponseDto,
} from './dto/bulk-reject-suggestions.dto';
import { MarkGeneratedDto } from './dto/mark-generated.dto';
import { MarkGenerationFailedDto } from './dto/mark-generation-failed.dto';
import {
  TopicReviewApiError,
  TopicReviewConfigError,
  TopicReviewParseError,
} from './errors';
import { FindTopicSuggestionsResponseDto } from './dto/find-topic-suggestions-response.dto';
import { ListSuggestionsDto } from './dto/list-suggestions.dto';
import { RejectSuggestionDto } from './dto/reject-suggestion.dto';
import { RunReviewDto } from './dto/run-review.dto';
import { RunReviewResultDto } from './dto/run-review-result.dto';
import { TopicSuggestion } from './entities/topic-suggestion.entity';
import type { RunReviewResult } from './topic-suggestions.service';
import { TopicSuggestionsService } from './topic-suggestions.service';

@ApiTags('topic-suggestions (internal)')
@ApiHeader({
  name: 'x-internal-key',
  required: true,
  description: 'Internal API key for n8n-triggered topic review',
})
@Controller('internal/topic-suggestions')
@UseGuards(InternalApiKeyGuard)
export class InternalTopicSuggestionsController {
  constructor(
    private readonly topicSuggestionsService: TopicSuggestionsService,
  ) {}

  @Post('review')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Run AI topic review for a category',
    description: 'Internal endpoint intended for n8n only.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic review completed successfully',
    type: RunReviewResultDto,
    schema: {
      example: {
        categoryId: 'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
        categorySlug: 'physics',
        createdCount: 4,
        skippedCount: 0,
        usage: {
          inputTokens: 1500,
          outputTokens: 800,
          webSearchCount: 2,
          estimatedCostUsd: 0.0365,
        },
        suggestionIds: [
          '9d8adf20-c3d8-4038-ad40-45fe4b58d5cd',
          'fbb5e2b1-f10d-4ea0-bfdc-92b7adb58b87',
        ],
      },
    },
  })
  async runReview(
    @Body() dto: RunReviewDto,
  ): Promise<RunReviewResult> {
    try {
      return await this.topicSuggestionsService.runReviewForCategory(
        dto.categoryId,
        dto.workflowRunId === undefined
          ? undefined
          : { workflowRunId: dto.workflowRunId },
      );
    } catch (error) {
      if (error instanceof TopicReviewConfigError) {
        throw new InternalServerErrorException(error.message);
      }

      if (
        error instanceof TopicReviewApiError ||
        error instanceof TopicReviewParseError
      ) {
        throw new BadGatewayException(error.message);
      }

      throw error;
    }
  }

  @Post(':id/mark-generated')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mark a topic suggestion as generated with its new post id',
    description:
      'Internal endpoint called by n8n after content-generator creates a Post.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Suggestion marked as generated successfully',
    type: TopicSuggestion,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Suggestion or post not found',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Suggestion must be in approved to mark as generated',
  })
  async markGenerated(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: MarkGeneratedDto,
  ): Promise<TopicSuggestion> {
    return this.topicSuggestionsService.markGenerated(id, dto.postId);
  }

  @Post(':id/mark-generation-failed')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Record a generation failure and keep the suggestion retryable',
    description:
      'Internal endpoint called by n8n when the content-generator workflow fails.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Suggestion updated with generation error',
    type: TopicSuggestion,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Suggestion not found',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Suggestion is not in a retryable state',
  })
  async markGenerationFailed(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: MarkGenerationFailedDto,
  ): Promise<TopicSuggestion> {
    return this.topicSuggestionsService.markGenerationFailed(
      id,
      dto.errorMessage,
      dto.failedStage,
    );
  }
}

@ApiTags('topic-suggestions')
@ApiBearerAuth()
@Controller('topic-suggestions')
@UseGuards(ApiKeyGuard)
export class TopicSuggestionsController {
  constructor(
    private readonly topicSuggestionsService: TopicSuggestionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List topic suggestions',
    description: 'Protected with the admin API key.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic suggestions returned successfully',
    type: FindTopicSuggestionsResponseDto,
    schema: {
      example: {
        items: [],
        total: 0,
        page: 1,
        pageSize: 20,
      },
    },
  })
  async findAll(
    @Query() filters: ListSuggestionsDto,
  ): Promise<FindTopicSuggestionsResponseDto> {
    return this.topicSuggestionsService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a topic suggestion by id' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic suggestion returned successfully',
    type: TopicSuggestion,
    schema: {
      example: {
        id: '9d8adf20-c3d8-4038-ad40-45fe4b58d5cd',
        categoryId: 'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
        category: {
          id: 'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
          slug: 'physics',
          nameUk: 'Фізика',
        },
        titleUk: 'Новий прорив у квантовій телепортації',
        summaryUk: 'AI відібрав тему через сильний науковий інтерес і доступні джерела.',
        sources: [
          {
            url: 'https://example.com/article',
            title: 'Nature coverage',
            publishedAt: '2026-04-19T06:15:00.000Z',
          },
        ],
        aiReasoning: 'Strong public-interest science topic with clear practical context.',
        status: 'pending_approval',
        rejectionReason: null,
        rejectedBy: null,
        rejectedAt: null,
        approvedBy: null,
        approvedAt: null,
        generatedPostId: null,
        expiresAt: '2026-04-21T08:00:00.000Z',
        createdAt: '2026-04-19T08:00:00.000Z',
        updatedAt: '2026-04-19T08:00:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Topic suggestion was not found',
  })
  async findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<TopicSuggestion> {
    return this.topicSuggestionsService.findOne(id);
  }

  @Post('bulk-reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject multiple pending topic suggestions' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Bulk rejection completed',
    type: BulkRejectSuggestionsResponseDto,
  })
  async bulkReject(
    @Body() dto: BulkRejectSuggestionsDto,
  ): Promise<BulkRejectSuggestionsResponseDto> {
    return this.topicSuggestionsService.bulkReject(dto.ids, ADMIN_ACTOR, dto.reason);
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve a pending topic suggestion' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic suggestion approved successfully',
    type: TopicSuggestion,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Suggestion must be pending and not expired to approve',
  })
  async approve(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() _dto: ApproveSuggestionDto,
  ): Promise<TopicSuggestion> {
    return this.topicSuggestionsService.approve(id, ADMIN_ACTOR);
  }

  @Post(':id/retry-generation')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Retry content generation for an approved suggestion',
    description:
      'Re-triggers the content-generator webhook for suggestions stuck in approved with a generation error.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Retry initiated successfully',
    type: TopicSuggestion,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Suggestion has no prior failed generation to retry',
  })
  @ApiResponse({
    status: HttpStatus.BAD_GATEWAY,
    description: 'Failed to reach the content-generator webhook',
  })
  async retryGeneration(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<TopicSuggestion> {
    return this.topicSuggestionsService.retryGeneration(id, ADMIN_ACTOR);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a pending topic suggestion' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic suggestion rejected successfully',
    type: TopicSuggestion,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Suggestion must be pending to reject',
  })
  async reject(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RejectSuggestionDto,
  ): Promise<TopicSuggestion> {
    return this.topicSuggestionsService.reject(id, ADMIN_ACTOR, dto.reason);
  }

  @Post('expire-stale')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Expire stale pending topic suggestions',
    description:
      'Marks pending suggestions as expired when their TTL has passed.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Stale suggestions expired successfully',
    type: ExpireStaleSuggestionsResponseDto,
    schema: {
      example: {
        expiredCount: 2,
      },
    },
  })
  async expireStale(): Promise<ExpireStaleSuggestionsResponseDto> {
    return this.topicSuggestionsService.expireStaleSuggestions();
  }
}

const ADMIN_ACTOR = 'admin';
