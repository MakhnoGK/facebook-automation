import { Injectable } from '@nestjs/common';
import type { RawArticle } from '@facebook-automation/shared';
import { PostsService } from '../../posts/posts.service';
import { NasaApodCollectorService } from '../../news-collector/nasa-apod-collector.service';
import { AbstractJob } from '../contracts/abstract-job';
import type { StepContext } from '../contracts/step-context';
import type { StepDefinition } from '../contracts/step-definition';
import { PRODUCTION_JOB_NAMES } from '../constants/production-job.constants';
import { JobOutputService } from '../services/job-output.service';
import { asRecord, toIsoString } from './production-job.utils';

interface SerializedArticle {
  sourceUrl: string;
  sourceTitle: string;
  sourceName: RawArticle['sourceName'];
  rawContent: string;
  publishedAt: string;
}

@Injectable()
export class NasaCollectorJob extends AbstractJob {
  readonly name = PRODUCTION_JOB_NAMES.NASA_COLLECTOR;
  readonly timeoutMs = 30 * 60 * 1000;
  readonly onSuccess = PRODUCTION_JOB_NAMES.CONTENT_GENERATOR;
  readonly steps: StepDefinition[] = [
    { name: 'fetch-source', order: 1 },
    { name: 'normalize-items', order: 2 },
    { name: 'persist-posts', order: 3, resumeable: true },
  ];

  constructor(
    private readonly nasaApodCollectorService: NasaApodCollectorService,
    private readonly postsService: PostsService,
    private readonly jobOutputService: JobOutputService,
  ) {
    super();
  }

  async executeStep(stepName: string, context: StepContext): Promise<void> {
    switch (stepName) {
      case 'fetch-source':
        await this.fetchSource(context);
        return;
      case 'normalize-items':
        await this.normalizeItems(context);
        return;
      case 'persist-posts':
        await this.persistPosts(context);
        return;
      default:
        throw new Error(`Unknown step "${stepName}" for "${this.name}"`);
    }
  }

  private async fetchSource(context: StepContext): Promise<void> {
    const articles = await this.nasaApodCollectorService.collect();

    await context.setOutput({
      rawArticles: articles.map(serializeArticle),
      sourceName: 'nasa_apod',
    });
  }

  private async normalizeItems(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const rawArticles = Array.isArray(output?.['rawArticles'])
      ? output['rawArticles']
      : [];

    await context.mergeOutput({
      normalizedArticles: rawArticles,
    });
  }

  private async persistPosts(context: StepContext): Promise<void> {
    const output = asRecord(await this.jobOutputService.getOutput(context.jobRunId));
    const normalizedArticles = (Array.isArray(output?.['normalizedArticles'])
      ? output['normalizedArticles']
      : []) as SerializedArticle[];
    const startIndex = (context.cursor?.lastProcessedIndex ?? -1) + 1;
    const createdPostIds: number[] = [];
    const duplicatePostIds: number[] = [];

    await context.setItemsTotal(normalizedArticles.length);

    for (let index = startIndex; index < normalizedArticles.length; index += 1) {
      await context.throwIfCancelled();

      const article = normalizedArticles[index];
      const result = await this.postsService.ingestRawPost({
        sourceUrl: article.sourceUrl,
        sourceTitle: article.sourceTitle,
        sourceName: article.sourceName,
        rawContent: article.rawContent,
        publishedAt: article.publishedAt,
      });

      if (result.isDuplicate) {
        duplicatePostIds.push(result.id);
      } else {
        createdPostIds.push(result.id);
      }

      await context.saveProgress({
        itemsTotal: normalizedArticles.length,
        itemsDone: index + 1,
        cursor: {
          lastProcessedIndex: index,
          lastProcessedId: article.sourceUrl,
        },
      });
    }

    await context.mergeOutput({
      postIds: createdPostIds,
      createdPostIds,
      duplicatePostIds,
      totalFetched: normalizedArticles.length,
      sourceName: 'nasa_apod',
    });
  }
}

const serializeArticle = (article: RawArticle): SerializedArticle => ({
  sourceUrl: article.sourceUrl,
  sourceTitle: article.sourceTitle,
  sourceName: article.sourceName,
  rawContent: article.rawContent,
  publishedAt: toIsoString(article.publishedAt),
});
