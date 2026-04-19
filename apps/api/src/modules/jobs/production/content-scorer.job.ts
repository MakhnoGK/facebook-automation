import { Injectable } from '@nestjs/common';
import { PostStatus } from '@facebook-automation/shared';
import { BudgetService } from '../../budget/budget.service';
import { PostsService } from '../../posts/posts.service';
import { PostVersionsService } from '../../posts/post-versions.service';
import { AbstractJob } from '../contracts/abstract-job';
import type { StepContext } from '../contracts/step-context';
import type { StepDefinition } from '../contracts/step-definition';
import { PRODUCTION_JOB_NAMES } from '../constants/production-job.constants';
import { JobOutputService } from '../services/job-output.service';
import { AnthropicJobsAiService } from './services/anthropic-jobs-ai.service';
import { asRecord, getNumberArray, uniqueNumbers } from './production-job.utils';

@Injectable()
export class ContentScorerJob extends AbstractJob {
  readonly name = PRODUCTION_JOB_NAMES.CONTENT_SCORER;
  readonly timeoutMs = 60 * 60 * 1000;
  readonly steps: StepDefinition[] = [
    { name: 'load-posts', order: 1 },
    { name: 'score-content', order: 2, resumeable: true },
    { name: 'persist-score-and-status', order: 3 },
  ];

  constructor(
    private readonly postsService: PostsService,
    private readonly postVersionsService: PostVersionsService,
    private readonly jobOutputService: JobOutputService,
    private readonly anthropicJobsAiService: AnthropicJobsAiService,
    private readonly budgetService: BudgetService,
  ) {
    super();
  }

  async executeStep(stepName: string, context: StepContext): Promise<void> {
    switch (stepName) {
      case 'load-posts':
        await this.loadPosts(context);
        return;
      case 'score-content':
        await this.scoreContent(context);
        return;
      case 'persist-score-and-status':
        await this.persistScoreAndStatus(context);
        return;
      default:
        throw new Error(`Unknown step "${stepName}" for "${this.name}"`);
    }
  }

  private async loadPosts(context: StepContext): Promise<void> {
    const payload = asRecord(context.payload);
    let postIds = getNumberArray(payload, 'postIds');

    if (postIds.length === 0) {
      const posts = await this.postsService.findAll({
        status: PostStatus.SCORED,
        limit: 10,
      });
      postIds = posts.data.map((post) => post.id);
    }

    await context.setOutput({
      postIds,
      failedPostIds: [],
    });
  }

  private async scoreContent(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const postIds = getNumberArray(output, 'postIds');
    const failedPostIds = new Set(getNumberArray(output, 'failedPostIds'));
    const successfulPostIds: number[] = [];
    const startIndex = (context.cursor?.lastProcessedIndex ?? -1) + 1;

    await context.setItemsTotal(postIds.length);

    for (let index = startIndex; index < postIds.length; index += 1) {
      await context.throwIfCancelled();

      const postId = postIds[index];

      try {
        const post = await this.postsService.findById(postId);
        const textToScore = post.generatedText?.trim() ?? '';

        if (textToScore === '') {
          throw new Error('Generated post text is missing');
        }

        const scoreResult = await this.budgetService.track(
          {
            provider: 'anthropic',
            operation: 'score_content',
            jobName: this.name,
            jobRunId: context.jobRunId,
          },
          async () => {
            const response = await this.anthropicJobsAiService.scoreContent(
              textToScore,
            );

            return {
              result: response.parsed,
              usage: {
                costUsd: response.costUsd,
                tokensInput: response.inputTokens,
                tokensOutput: response.outputTokens,
              },
            };
          },
        );

        await this.postVersionsService.updateActiveScore(post.id, {
          score: {
            value: Number(scoreResult.score.toFixed(2)),
            recommendation: scoreResult.recommendation,
            dimensions: scoreResult.dimensions,
            reasoning: scoreResult.reasoning,
            suggestedForGroups: scoreResult.suggestedForGroups,
          },
          scorerSuggestions: scoreResult.improvement,
        });

        await this.postsService.updateScore(post.id, {
          scorerScore: Number(scoreResult.score.toFixed(2)),
          scorerRecommendation: scoreResult.recommendation as 'top' | 'standard' | 'review',
          scorerDimensions: scoreResult.dimensions,
          scorerReasoning: scoreResult.reasoning,
          scorerImprovement: scoreResult.improvement,
          suggestedForGroups: scoreResult.suggestedForGroups,
        });

        successfulPostIds.push(post.id);
      } catch (error) {
        failedPostIds.add(postId);
        await this.postsService.updateInternalPost(postId, {
          status: PostStatus.SCORED,
          systemNote: error instanceof Error ? error.message : String(error),
        });
      }

      await context.saveProgress({
        itemsTotal: postIds.length,
        itemsDone: index + 1,
        cursor: {
          lastProcessedIndex: index,
          lastProcessedId: String(postId),
        },
      });
    }

    await context.mergeOutput({
      postIds: uniqueNumbers(successfulPostIds),
      failedPostIds: [...failedPostIds],
    });
  }

  private async persistScoreAndStatus(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const postIds = getNumberArray(output, 'postIds');
    const failedPostIds = getNumberArray(output, 'failedPostIds');

    await context.mergeOutput({
      scoredCount: postIds.length,
      failedCount: failedPostIds.length,
    });
  }
}
