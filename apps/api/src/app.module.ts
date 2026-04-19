import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import Joi from 'joi';
import { resolve } from 'node:path';
import type { AnthropicConfig } from './config/anthropic.config';
import { anthropicConfig } from './config/anthropic.config';
import { appConfig } from './config/app.config';
import { facebookConfig } from './config/app.config';
import { notificationsConfig } from './config/app.config';
import type {
  AppConfig,
  FacebookConfig,
  NotificationsConfig,
} from './config/app.config';
import type { BudgetConfig } from './config/budget.config';
import { budgetConfig } from './config/budget.config';
import type { ContentGeneratorConfig } from './config/content-generator.config';
import { contentGeneratorConfig } from './config/content-generator.config';
import type { DatabaseConfig } from './config/database.config';
import { databaseConfig } from './config/database.config';
import type { MetricsConfig } from './config/metrics.config';
import { metricsConfig } from './config/metrics.config';
import type { OpenAiConfig } from './config/openai.config';
import { openAiConfig } from './config/openai.config';
import type { QueueConfig } from './config/queue.config';
import { queueConfig } from './config/queue.config';
import type { TopicReviewConfig } from './config/topic-review.config';
import { topicReviewConfig } from './config/topic-review.config';
import { createDatabaseOptions } from './database/database-options';
import { AiModule } from './modules/ai/ai.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ApiUsageModule } from './modules/api-usage/api-usage.module';
import { BudgetModule } from './modules/budget/budget.module';
import { CommentsModule } from './modules/comments/comments.module';
import { CredentialsModule } from './modules/credentials/credentials.module';
import { FacebookModule } from './modules/facebook/facebook.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { NewsCollectorModule } from './modules/news-collector/news-collector.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PostsModule } from './modules/posts/posts.module';
import { QueueModule } from './modules/queue/queue.module';
import { TopicCategoriesModule } from './modules/topic-categories/topic-categories.module';
import { TopicSuggestionsModule } from './modules/topic-suggestions/topic-suggestions.module';
import { WorkflowsModule } from './modules/workflows/workflows.module';

const repoRoot = resolve(process.cwd(), '../..');

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        appConfig,
        facebookConfig,
        notificationsConfig,
        databaseConfig,
        topicReviewConfig,
        anthropicConfig,
        contentGeneratorConfig,
        queueConfig,
        metricsConfig,
        budgetConfig,
        openAiConfig,
      ],
      envFilePath: [
        resolve(repoRoot, '.env.local'),
        resolve(repoRoot, '.env.prod'),
        resolve(repoRoot, '.env'),
        resolve(process.cwd(), '.env.local'),
        resolve(process.cwd(), '.env.prod'),
        resolve(process.cwd(), '.env'),
      ],
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'test', 'production')
          .default('development'),
        PORT: Joi.number().integer().port().default(3001),
        APP_URL: Joi.string().uri().default('http://localhost:3001'),
        ADMIN_URL: Joi.string().uri().default('http://localhost:5173'),
        JWT_SECRET: Joi.string().min(1).required(),
        JWT_EXPIRES_IN: Joi.string().min(1).default('7d'),
        DATABASE_HOST: Joi.string().hostname().default('localhost'),
        DATABASE_PORT: Joi.number().integer().port().default(5432),
        DATABASE_USER: Joi.string().min(1).default('postgres'),
        DATABASE_PASSWORD: Joi.string().allow('').default('password'),
        DATABASE_NAME: Joi.string().min(1).default('facebook_automation'),
        REDIS_URL: Joi.string().uri().default('redis://localhost:6379'),
        REDIS_PASSWORD: Joi.string().allow('').default(''),
        JOB_TIMEOUT_MS: Joi.number().integer().min(1).default(3_600_000),
        METRICS_ENABLED: Joi.boolean().default(true),
        METRICS_PORT: Joi.number().integer().port().default(9090),
        INTERNAL_API_KEY: Joi.string().min(32).required(),
        N8N_WEBHOOK_URL: Joi.string().uri().allow('').default(''),
        FACEBOOK_MOCK_MODE: Joi.boolean().default(true),
        FACEBOOK_PAGE_ID: Joi.string().when('FACEBOOK_MOCK_MODE', {
          is: false,
          then: Joi.required(),
          otherwise: Joi.allow('').optional(),
        }),
        FACEBOOK_APP_ID: Joi.string().when('FACEBOOK_MOCK_MODE', {
          is: false,
          then: Joi.required(),
          otherwise: Joi.allow('').optional(),
        }),
        FACEBOOK_APP_SECRET: Joi.string().when('FACEBOOK_MOCK_MODE', {
          is: false,
          then: Joi.required(),
          otherwise: Joi.allow('').optional(),
        }),
        FACEBOOK_ACCESS_TOKEN: Joi.string().allow('').optional(),
        TELEGRAM_BOT_TOKEN: Joi.string().allow('').optional(),
        TELEGRAM_CHAT_ID: Joi.string().allow('').optional(),
        ANTHROPIC_API_KEY: Joi.string().allow('').default(''),
        ANTHROPIC_MODEL: Joi.string().default('claude-sonnet-4-5'),
        ANTHROPIC_DAILY_BUDGET_USD: Joi.number().min(0).default(1),
        OPENAI_DAILY_BUDGET_USD: Joi.number().min(0).default(2),
        ANTHROPIC_WEB_SEARCH_ENABLED: Joi.boolean().default(true),
        OPENAI_API_KEY: Joi.string().allow('').default(''),
        OPENAI_IMAGE_MODEL: Joi.string().min(1).default('gpt-image-1'),
        OPENAI_IMAGE_GENERATION_COST_USD: Joi.number().min(0).default(0.034),
        TOPIC_REVIEW_LOOKBACK_HOURS: Joi.number()
          .integer()
          .min(1)
          .max(168)
          .default(48),
        TOPIC_SUGGESTION_TTL_HOURS: Joi.number()
          .integer()
          .min(1)
          .max(336)
          .default(48),
        TOPIC_REVIEW_CRON: Joi.string().min(1).default('0 6 * * *'),
        TOPIC_REVIEW_CRON_ENABLED: Joi.boolean().default(true),
        CONTENT_GENERATOR_MOCK_MODE: Joi.boolean().default(false),
        CONTENT_GENERATOR_WEBHOOK_URL: Joi.string().when(
          'CONTENT_GENERATOR_MOCK_MODE',
          {
            is: false,
            then: Joi.string().uri().allow('').default(''),
            otherwise: Joi.string().allow('').default(''),
          },
        ),
        CONTENT_GENERATOR_AUTH_HEADER: Joi.string()
          .min(1)
          .default('x-internal-api-key'),
      }),
      validationOptions: {
        abortEarly: false,
      },
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (
        config: ConfigService<
          {
            app: AppConfig;
            facebook: FacebookConfig;
            notifications: NotificationsConfig;
            database: DatabaseConfig;
            topicReview: TopicReviewConfig;
            anthropic: AnthropicConfig;
            contentGenerator: ContentGeneratorConfig;
            queue: QueueConfig;
            metrics: MetricsConfig;
            budget: BudgetConfig;
            openai: OpenAiConfig;
          },
          true
        >,
      ): TypeOrmModuleOptions => {
        const app = config.get('app', { infer: true });
        const database = config.get('database', { infer: true });

        return createDatabaseOptions(database, app.nodeEnv);
      },
    }),
    QueueModule,
    JobsModule,
    MetricsModule,
    BudgetModule,
    PostsModule,
    CommentsModule,
    WorkflowsModule,
    AnalyticsModule,
    ApiUsageModule,
    CredentialsModule,
    FacebookModule,
    AiModule,
    NotificationsModule,
    NewsCollectorModule,
    TopicCategoriesModule,
    TopicSuggestionsModule,
  ],
})
export class AppModule {}
