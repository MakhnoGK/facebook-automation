import { Injectable } from '@nestjs/common';
import { NotificationLevel } from '@facebook-automation/shared';
import { TopicCategoriesService } from '../../topic-categories/topic-categories.service';
import { TopicSuggestionsService } from '../../topic-suggestions/topic-suggestions.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { AbstractJob } from '../contracts/abstract-job';
import type { StepContext } from '../contracts/step-context';
import type { StepDefinition } from '../contracts/step-definition';
import { PRODUCTION_JOB_NAMES } from '../constants/production-job.constants';
import { JobOutputService } from '../services/job-output.service';
import { asRecord } from './production-job.utils';

interface SerializedCategory {
  id: string;
  slug: string;
  nameUk: string;
}

@Injectable()
export class TopicReviewerJob extends AbstractJob {
  readonly name = PRODUCTION_JOB_NAMES.TOPIC_REVIEWER;
  readonly timeoutMs = 60 * 60 * 1000;
  readonly steps: StepDefinition[] = [
    { name: 'load-categories', order: 1 },
    { name: 'review-categories', order: 2, resumeable: true },
    { name: 'persist-suggestions', order: 3 },
    { name: 'notify-summary', order: 4 },
  ];

  constructor(
    private readonly topicCategoriesService: TopicCategoriesService,
    private readonly topicSuggestionsService: TopicSuggestionsService,
    private readonly jobOutputService: JobOutputService,
    private readonly notificationsService: NotificationsService,
  ) {
    super();
  }

  async executeStep(stepName: string, context: StepContext): Promise<void> {
    switch (stepName) {
      case 'load-categories':
        await this.loadCategories(context);
        return;
      case 'review-categories':
        await this.reviewCategories(context);
        return;
      case 'persist-suggestions':
        await this.persistSuggestions(context);
        return;
      case 'notify-summary':
        await this.notifySummary(context);
        return;
      default:
        throw new Error(`Unknown step "${stepName}" for "${this.name}"`);
    }
  }

  private async loadCategories(context: StepContext): Promise<void> {
    const categories = await this.topicCategoriesService.findAll({
      enabled: true,
      includeDeleted: false,
    });

    await context.setOutput({
      categories: categories.map((category) => ({
        id: category.id,
        slug: category.slug,
        nameUk: category.nameUk,
      })),
      reviewedCategoryIds: [],
      failedCategorySlugs: [],
      createdCount: 0,
      skippedCount: 0,
      webSearchCount: 0,
      estimatedCostUsd: 0,
      suggestionIds: [],
    });
  }

  private async reviewCategories(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const categories = (Array.isArray(output?.['categories'])
      ? output['categories']
      : []) as SerializedCategory[];
    const startIndex = (context.cursor?.lastProcessedIndex ?? -1) + 1;
    let createdCount = toNumber(output?.['createdCount']);
    let skippedCount = toNumber(output?.['skippedCount']);
    let webSearchCount = toNumber(output?.['webSearchCount']);
    let estimatedCostUsd = toNumber(output?.['estimatedCostUsd']);
    const suggestionIds = Array.isArray(output?.['suggestionIds'])
      ? [...output['suggestionIds']]
      : [];
    const failedCategorySlugs = Array.isArray(output?.['failedCategorySlugs'])
      ? [...output['failedCategorySlugs']]
      : [];
    const reviewedCategoryIds = Array.isArray(output?.['reviewedCategoryIds'])
      ? [...output['reviewedCategoryIds']]
      : [];

    await context.setItemsTotal(categories.length);

    for (let index = startIndex; index < categories.length; index += 1) {
      await context.throwIfCancelled();

      const category = categories[index];

      try {
        const result = await this.topicSuggestionsService.runReviewForCategory(
          category.id,
          {
            jobRunId: context.jobRunId,
          },
        );

        createdCount += result.createdCount;
        skippedCount += result.skippedCount;
        webSearchCount += result.usage.webSearchCount;
        estimatedCostUsd += result.usage.estimatedCostUsd;
        suggestionIds.push(...result.suggestionIds);
        reviewedCategoryIds.push(result.categoryId);
      } catch (error) {
        failedCategorySlugs.push(category.slug);
        context.logger.error(
          `Topic review failed for category "${category.slug}": ${error instanceof Error ? error.message : String(error)}`,
        );
      }

      await context.saveProgress({
        itemsTotal: categories.length,
        itemsDone: index + 1,
        cursor: {
          lastProcessedIndex: index,
          lastProcessedId: category.id,
        },
      });
    }

    await context.mergeOutput({
      reviewedCategoryIds,
      failedCategorySlugs,
      createdCount,
      skippedCount,
      webSearchCount,
      estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
      suggestionIds,
    });
  }

  private async persistSuggestions(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const categories = Array.isArray(output?.['categories']) ? output['categories'] : [];
    const failedCategorySlugs = Array.isArray(output?.['failedCategorySlugs'])
      ? output['failedCategorySlugs']
      : [];

    await context.mergeOutput({
      reviewedCategoriesCount: categories.length,
      failedCategoriesCount: failedCategorySlugs.length,
    });
  }

  private async notifySummary(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const failedCategorySlugs = Array.isArray(output?.['failedCategorySlugs'])
      ? output['failedCategorySlugs']
      : [];
    const createdCount = toNumber(output?.['createdCount']);
    const skippedCount = toNumber(output?.['skippedCount']);
    const eventKey =
      failedCategorySlugs.length > 0
        ? 'topics.review_partial_failure'
        : 'topics.review_completed';

    await this.notificationsService.notify({
      eventKey,
      level:
        failedCategorySlugs.length > 0
          ? NotificationLevel.WARNING
          : NotificationLevel.INFO,
      message: `Topic review finished (${createdCount} created, ${skippedCount} skipped)`,
      lines: [
        `jobRunId: ${context.jobRunId}`,
        `created: ${createdCount}`,
        `skipped: ${skippedCount}`,
        ...(failedCategorySlugs.length > 0
          ? [`failedCategories: ${failedCategorySlugs.join(', ')}`]
          : []),
      ],
      dedupKey: `topic-review:${context.jobRunId}`,
    });
  }
}

const toNumber = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;
