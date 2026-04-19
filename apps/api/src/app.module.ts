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
import type { ContentGeneratorConfig } from './config/content-generator.config';
import { contentGeneratorConfig } from './config/content-generator.config';
import type { DatabaseConfig } from './config/database.config';
import { databaseConfig } from './config/database.config';
import type { TopicReviewConfig } from './config/topic-review.config';
import { topicReviewConfig } from './config/topic-review.config';
import { createDatabaseOptions } from './database/database-options';
import { AiModule } from './modules/ai/ai.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ApiUsageModule } from './modules/api-usage/api-usage.module';
import { CommentsModule } from './modules/comments/comments.module';
import { CredentialsModule } from './modules/credentials/credentials.module';
import { FacebookModule } from './modules/facebook/facebook.module';
import { NewsCollectorModule } from './modules/news-collector/news-collector.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PostsModule } from './modules/posts/posts.module';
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
        JWT_SECRET: Joi.string().min(1).required(),
        JWT_EXPIRES_IN: Joi.string().min(1).default('7d'),
        DATABASE_HOST: Joi.string().hostname().default('localhost'),
        DATABASE_PORT: Joi.number().integer().port().default(5432),
        DATABASE_USER: Joi.string().min(1).default('postgres'),
        DATABASE_PASSWORD: Joi.string().allow('').default('password'),
        DATABASE_NAME: Joi.string().min(1).default('facebook_automation'),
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
        ANTHROPIC_WEB_SEARCH_ENABLED: Joi.boolean().default(true),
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
          },
          true
        >,
      ): TypeOrmModuleOptions => {
        const app = config.get('app', { infer: true });
        const database = config.get('database', { infer: true });

        return createDatabaseOptions(database, app.nodeEnv);
      },
    }),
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
