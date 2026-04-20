import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { BudgetModule } from '../budget/budget.module';
import { ArxivCollectorService } from '../news-collector/arxiv-collector.service';
import { NasaApodCollectorService } from '../news-collector/nasa-apod-collector.service';
import { NewsCollectorModule } from '../news-collector/news-collector.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PostsModule } from '../posts/posts.module';
import { TopicCategoriesModule } from '../topic-categories/topic-categories.module';
import { TopicSuggestionsModule } from '../topic-suggestions/topic-suggestions.module';
import { JobConfigEntity } from './entities/job-config.entity';
import { JobRunEntity } from './entities/job-run.entity';
import { JobStepEntity } from './entities/job-step.entity';
import { InternalRuntimeDemoJob } from './internal/internal-runtime-demo.job';
import { ArxivCollectorJob } from './production/arxiv-collector.job';
import { ContentGeneratorJob } from './production/content-generator.job';
import { ContentScorerJob } from './production/content-scorer.job';
import { ImageGeneratorJob } from './production/image-generator.job';
import { NasaCollectorJob } from './production/nasa-collector.job';
import { TopicReviewerJob } from './production/topic-reviewer.job';
import { AnthropicJobsAiService } from './production/services/anthropic-jobs-ai.service';
import { OpenAiImageGenerationService } from './production/services/openai-image-generation.service';
import { JOB_DEFINITION_TOKEN } from './jobs.tokens';
import { JobsController } from './jobs.controller';
import { JobsRegistryService } from './jobs-registry.service';
import { JobsRepository } from './jobs.repository';
import { JobsService } from './jobs.service';
import { ChainOrchestratorService } from './services/chain-orchestrator.service';
import { JobCancellationService } from './services/job-cancellation.service';
import { JobLockService } from './services/job-lock.service';
import { JobOutputService } from './services/job-output.service';
import { JobRunnerService } from './services/job-runner.service';
import { JobRunStateService } from './services/job-run-state.service';
import { JobsRuntimeService } from './services/jobs-runtime.service';
import { JobsSchedulerService } from './services/jobs-scheduler.service';
import { JobStepStateService } from './services/job-step-state.service';
import { ResumeManagerService } from './services/resume-manager.service';
import { StepExecutorService } from './services/step-executor.service';

@Module({
  imports: [
    ConfigModule,
    BudgetModule,
    NewsCollectorModule,
    NotificationsModule,
    forwardRef(() => PostsModule),
    TopicCategoriesModule,
    forwardRef(() => TopicSuggestionsModule),
    TypeOrmModule.forFeature([JobConfigEntity, JobRunEntity, JobStepEntity]),
  ],
  controllers: [JobsController],
  providers: [
    ApiKeyGuard,
    ArxivCollectorService,
    NasaApodCollectorService,
    InternalRuntimeDemoJob,
    AnthropicJobsAiService,
    OpenAiImageGenerationService,
    ArxivCollectorJob,
    NasaCollectorJob,
    TopicReviewerJob,
    ContentGeneratorJob,
    ImageGeneratorJob,
    ContentScorerJob,
    {
      provide: JOB_DEFINITION_TOKEN,
      useFactory: (
        internalRuntimeDemoJob: InternalRuntimeDemoJob,
        arxivCollectorJob: ArxivCollectorJob,
        nasaCollectorJob: NasaCollectorJob,
        topicReviewerJob: TopicReviewerJob,
        contentGeneratorJob: ContentGeneratorJob,
        imageGeneratorJob: ImageGeneratorJob,
        contentScorerJob: ContentScorerJob,
      ) => [
        internalRuntimeDemoJob,
        arxivCollectorJob,
        nasaCollectorJob,
        topicReviewerJob,
        contentGeneratorJob,
        imageGeneratorJob,
        contentScorerJob,
      ],
      inject: [
        InternalRuntimeDemoJob,
        ArxivCollectorJob,
        NasaCollectorJob,
        TopicReviewerJob,
        ContentGeneratorJob,
        ImageGeneratorJob,
        ContentScorerJob,
      ],
    },
    JobsRegistryService,
    JobsRepository,
    JobsService,
    JobRunStateService,
    JobStepStateService,
    JobOutputService,
    JobCancellationService,
    ResumeManagerService,
    JobLockService,
    StepExecutorService,
    JobRunnerService,
    JobsSchedulerService,
    ChainOrchestratorService,
    JobsRuntimeService,
  ],
  exports: [JobsRegistryService, JobsService, JobRunnerService, TypeOrmModule],
})
export class JobsModule {}
