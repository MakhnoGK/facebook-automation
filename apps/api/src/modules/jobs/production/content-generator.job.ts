import { Injectable } from '@nestjs/common';
import { PostStatus } from '@facebook-automation/shared';
import { BudgetService } from '../../budget/budget.service';
import { PostsService } from '../../posts/posts.service';
import { PostVersionsService } from '../../posts/post-versions.service';
import { TopicSuggestionsService } from '../../topic-suggestions/topic-suggestions.service';
import { AbstractJob } from '../contracts/abstract-job';
import type { StepContext } from '../contracts/step-context';
import type { StepDefinition } from '../contracts/step-definition';
import { PRODUCTION_JOB_NAMES } from '../constants/production-job.constants';
import { JobOutputService } from '../services/job-output.service';
import { AnthropicJobsAiService } from './services/anthropic-jobs-ai.service';
import {
  asRecord,
  getNumberArray,
  getStringArray,
  getStringValue,
  uniqueNumbers,
} from './production-job.utils';

interface SuggestionPostMapping {
  suggestionId: string;
  postId: number;
}

@Injectable()
export class ContentGeneratorJob extends AbstractJob {
  readonly name = PRODUCTION_JOB_NAMES.CONTENT_GENERATOR;
  readonly timeoutMs = 60 * 60 * 1000;
  readonly onSuccess = PRODUCTION_JOB_NAMES.IMAGE_GENERATOR;
  readonly steps: StepDefinition[] = [
    { name: 'load-input', order: 1 },
    { name: 'create-or-load-post', order: 2, resumeable: true },
    { name: 'generate-text', order: 3, resumeable: true },
    { name: 'persist-generated-content', order: 4 },
  ];

  constructor(
    private readonly postsService: PostsService,
    private readonly postVersionsService: PostVersionsService,
    private readonly topicSuggestionsService: TopicSuggestionsService,
    private readonly jobOutputService: JobOutputService,
    private readonly anthropicJobsAiService: AnthropicJobsAiService,
    private readonly budgetService: BudgetService,
  ) {
    super();
  }

  async executeStep(stepName: string, context: StepContext): Promise<void> {
    switch (stepName) {
      case 'load-input':
        await this.loadInput(context);
        return;
      case 'create-or-load-post':
        await this.createOrLoadPost(context);
        return;
      case 'generate-text':
        await this.generateText(context);
        return;
      case 'persist-generated-content':
        await this.persistGeneratedContent(context);
        return;
      default:
        throw new Error(`Unknown step "${stepName}" for "${this.name}"`);
    }
  }

  private async loadInput(context: StepContext): Promise<void> {
    const payload = asRecord(context.payload);
    const payloadPostIds = getNumberArray(payload, 'postIds');
    const payloadSuggestionIds = getStringArray(payload, 'suggestionIds');
    let postIds = payloadPostIds;

    if (postIds.length === 0 && payloadSuggestionIds.length === 0) {
      const posts = await this.postsService.findAll({
        status: PostStatus.DRAFT,
        limit: 10,
      });
      postIds = posts.data.map((post) => post.id);
    }

    await context.setOutput({
      source: getStringValue(payload, 'source') ?? 'runtime',
      postIds,
      suggestionIds: payloadSuggestionIds,
      improvementHint: getStringValue(payload, 'improvementHint'),
      failedPostIds: [],
      failedSuggestionIds: [],
    });
  }

  private async createOrLoadPost(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const suggestionIds = getStringArray(output, 'suggestionIds');
    const postIds = getNumberArray(output, 'postIds');
    const existingMappings = getSuggestionMappings(output?.['suggestionPostMappings']);
    const startIndex = (context.cursor?.lastProcessedIndex ?? -1) + 1;
    const mappings = [...existingMappings];
    const resolvedPostIds = [...postIds];

    await context.setItemsTotal(suggestionIds.length);

    for (let index = startIndex; index < suggestionIds.length; index += 1) {
      await context.throwIfCancelled();

      const suggestionId = suggestionIds[index];
      const suggestion = await this.topicSuggestionsService.findOne(suggestionId);
      const post = await this.postsService.createFromSuggestion({
        sourceTitle: suggestion.titleUk,
        rawContent: buildSuggestionRawContent(suggestion),
        sourceSuggestionId: suggestion.id,
        sources: suggestion.sources.map((source) => ({
          url: source.url,
          title: source.title,
        })),
      });

      mappings.push({ suggestionId, postId: post.id });
      resolvedPostIds.push(post.id);

      await context.saveProgress({
        itemsTotal: suggestionIds.length,
        itemsDone: index + 1,
        cursor: {
          lastProcessedIndex: index,
          lastProcessedId: suggestionId,
        },
      });
    }

    await context.mergeOutput({
      postIds: uniqueNumbers(resolvedPostIds),
      suggestionPostMappings: mappings,
    });
  }

  private async generateText(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const postIds = getNumberArray(output, 'postIds');
    const improvementHint = getStringValue(output, 'improvementHint');
    const mappings = getSuggestionMappings(output?.['suggestionPostMappings']);
    const failedPostIds = new Set(getNumberArray(output, 'failedPostIds'));
    const failedSuggestionIds = new Set(getStringArray(output, 'failedSuggestionIds'));
    const generatedPostIds: number[] = [];
    const startIndex = (context.cursor?.lastProcessedIndex ?? -1) + 1;

    await context.setItemsTotal(postIds.length);

    for (let index = startIndex; index < postIds.length; index += 1) {
      await context.throwIfCancelled();

      const postId = postIds[index];
      const suggestionId = mappings.find((item) => item.postId === postId)?.suggestionId;

      try {
        const post = await this.postsService.findById(postId);

        if (improvementHint === null && post.status === PostStatus.GENERATED) {
          generatedPostIds.push(post.id);
          await context.saveProgress({
            itemsTotal: postIds.length,
            itemsDone: index + 1,
            cursor: {
              lastProcessedIndex: index,
              lastProcessedId: String(postId),
            },
          });
          continue;
        }

        const generated = await this.budgetService.track(
          {
            provider: 'anthropic',
            operation: 'generate_content',
            jobName: this.name,
            jobRunId: context.jobRunId,
          },
          async () => {
            const response = await this.anthropicJobsAiService.generateContent({
              sourceTitle: post.sourceTitle,
              rawContent: post.rawContent,
              improvementHint,
            });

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

        await this.postsService.updateGenerated(post.id, {
          generatedText: generated.postText,
          imagePrompt: generated.imagePrompt,
        });

        if (improvementHint === null) {
          await this.postVersionsService.createAutomatedVersion(
            post.id,
            generated.postText,
            generated.imagePrompt,
          );
        } else {
          await this.postVersionsService.createManualVersion(
            post.id,
            generated.postText,
            generated.imagePrompt,
          );
        }

        if (suggestionId !== undefined) {
          await this.topicSuggestionsService.markGenerated(suggestionId, post.id);
        }

        generatedPostIds.push(post.id);
      } catch (error) {
        failedPostIds.add(postId);

        if (suggestionId !== undefined) {
          failedSuggestionIds.add(suggestionId);
          await this.topicSuggestionsService.markGenerationFailed(
            suggestionId,
            error instanceof Error ? error.message : String(error),
            'content-generator',
          );
        } else {
          await this.postsService.updateInternalPost(postId, {
            status: PostStatus.DRAFT,
            systemNote:
              error instanceof Error ? error.message : String(error),
          });
        }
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
      postIds: uniqueNumbers(generatedPostIds),
      failedPostIds: [...failedPostIds],
      failedSuggestionIds: [...failedSuggestionIds],
    });
  }

  private async persistGeneratedContent(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const postIds = getNumberArray(output, 'postIds');
    const failedPostIds = getNumberArray(output, 'failedPostIds');

    await context.mergeOutput({
      generatedCount: postIds.length,
      failedCount: failedPostIds.length,
    });
  }
}

const getSuggestionMappings = (value: unknown): SuggestionPostMapping[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (item): item is SuggestionPostMapping =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as Record<string, unknown>)['suggestionId'] === 'string' &&
      typeof (item as Record<string, unknown>)['postId'] === 'number',
  );
};

const buildSuggestionRawContent = (
  suggestion: Awaited<ReturnType<TopicSuggestionsService['findOne']>>,
): string => {
  const sources =
    suggestion.sources.length === 0
      ? 'Sources: none'
      : [
          'Sources:',
          ...suggestion.sources.map((source) => `- ${source.title}: ${source.url}`),
        ].join('\n');

  return [
    `Title: ${suggestion.titleUk}`,
    '',
    `Summary: ${suggestion.summaryUk}`,
    '',
    sources,
  ].join('\n');
};
