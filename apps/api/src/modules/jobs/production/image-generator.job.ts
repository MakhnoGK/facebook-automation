import { Injectable } from '@nestjs/common';
import { PostStatus } from '@facebook-automation/shared';
import { BudgetService } from '../../budget/budget.service';
import { PostsService } from '../../posts/posts.service';
import { AbstractJob } from '../contracts/abstract-job';
import type { StepContext } from '../contracts/step-context';
import type { StepDefinition } from '../contracts/step-definition';
import { PRODUCTION_JOB_NAMES } from '../constants/production-job.constants';
import { JobOutputService } from '../services/job-output.service';
import { OpenAiImageGenerationService } from './services/openai-image-generation.service';
import {
  asRecord,
  getNumberArray,
  getStringValue,
  uniqueNumbers,
} from './production-job.utils';

@Injectable()
export class ImageGeneratorJob extends AbstractJob {
  readonly name = PRODUCTION_JOB_NAMES.IMAGE_GENERATOR;
  readonly timeoutMs = 60 * 60 * 1000;
  readonly onSuccess = PRODUCTION_JOB_NAMES.CONTENT_SCORER;
  readonly steps: StepDefinition[] = [
    { name: 'load-posts', order: 1 },
    { name: 'generate-image', order: 2, resumeable: true },
    { name: 'store-image', order: 3 },
  ];

  constructor(
    private readonly postsService: PostsService,
    private readonly jobOutputService: JobOutputService,
    private readonly openAiImageGenerationService: OpenAiImageGenerationService,
    private readonly budgetService: BudgetService,
  ) {
    super();
  }

  async executeStep(stepName: string, context: StepContext): Promise<void> {
    switch (stepName) {
      case 'load-posts':
        await this.loadPosts(context);
        return;
      case 'generate-image':
        await this.generateImage(context);
        return;
      case 'store-image':
        await this.storeImage(context);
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
        status: PostStatus.GENERATED,
        limit: 10,
      });
      postIds = posts.data.map((post) => post.id);
    }

    await context.setOutput({
      source: getStringValue(payload, 'source') ?? 'runtime',
      postIds,
      failedPostIds: [],
    });
  }

  private async generateImage(context: StepContext): Promise<void> {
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
        const imagePrompt = post.imagePrompt?.trim() ?? '';

        if (imagePrompt === '') {
          throw new Error('Image prompt is missing');
        }

        const generatedImage = await this.budgetService.track(
          {
            provider: 'openai',
            operation: 'generate_image',
            jobName: this.name,
            jobRunId: context.jobRunId,
          },
          async () => {
            const response = await this.openAiImageGenerationService.generateImage(
              imagePrompt,
            );

            return {
              result: response,
              usage: {
                costUsd: response.costUsd,
              },
            };
          },
        );

        await this.postsService.uploadGeneratedImage(post.id, {
          base64Data: generatedImage.base64Data,
          mimeType: generatedImage.mimeType,
          promptUsed: imagePrompt,
        });

        successfulPostIds.push(post.id);
      } catch (error) {
        failedPostIds.add(postId);
        await this.postsService.updateInternalPost(postId, {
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

  private async storeImage(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const postIds = getNumberArray(output, 'postIds');
    const failedPostIds = getNumberArray(output, 'failedPostIds');

    await context.mergeOutput({
      generatedCount: postIds.length,
      failedCount: failedPostIds.length,
    });
  }
}
