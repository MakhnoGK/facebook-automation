import {
  BadGatewayException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  InternalServerErrorException,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { InternalApiKeyGuard } from '../../common/guards/internal-api-key.guard';
import { ExpireStaleSuggestionsResponseDto } from './dto/expire-stale-suggestions-response.dto';
import {
  TopicReviewApiError,
  TopicReviewConfigError,
  TopicReviewParseError,
} from './errors';
import { FindTopicSuggestionsResponseDto } from './dto/find-topic-suggestions-response.dto';
import { ListSuggestionsDto } from './dto/list-suggestions.dto';
import { RunReviewDto } from './dto/run-review.dto';
import { RunReviewResultDto } from './dto/run-review-result.dto';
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
        dto.workflowRunId,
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
}

@ApiTags('topic-suggestions')
@ApiHeader({
  name: 'x-api-key',
  required: true,
  description: 'Admin API key',
})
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
      },
    },
  })
  async findAll(
    @Query() filters: ListSuggestionsDto,
  ): Promise<FindTopicSuggestionsResponseDto> {
    return this.topicSuggestionsService.findAll(filters);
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
