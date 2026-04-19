import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PostStatus } from '@facebook-automation/shared';
import { ApiUsageEntity } from '../../../modules/api-usage/entities/api-usage.entity';
import { PostAnalyticsEntity } from '../../../modules/analytics/entities/post-analytics.entity';
import { CommentEntity } from '../../../modules/comments/entities/comment.entity';
import { decimalTransformer } from '../../../database/transformers/decimal.transformer';
import type { JsonObject, JsonValue } from '../../../database/types/json.types';
import { PostContentVersionEntity } from './post-content-version.entity';
import { PostImageEntity } from './post-image.entity';

export enum PostSourceName {
  ARXIV = 'arxiv',
  DEVTO = 'devto',
  NASA_APOD = 'nasa_apod',
  REDDIT = 'reddit',
  MANUAL = 'manual',
}

export enum FacebookPostStatus {
  PUBLISHED = 'published',
  REJECTED = 'fb_rejected',
  ERROR = 'fb_error',
  FAILED = 'fb_failed',
}

@Entity({ name: 'posts' })
@Index('IDX_posts_status', ['status'])
@Index('IDX_posts_created_at', ['createdAt'])
@Index('IDX_posts_source_name', ['sourceName'])
export class PostEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'source_url', type: 'varchar', unique: true })
  sourceUrl!: string;

  @Column({ name: 'source_title', type: 'varchar' })
  sourceTitle!: string;

  @Column({ name: 'source_suggestion_id', type: 'uuid', nullable: true })
  sourceSuggestionId: string | null = null;

  @Column({
    name: 'source_name',
    type: 'enum',
    enum: PostSourceName,
    enumName: 'post_source_name_enum',
  })
  sourceName!: PostSourceName;

  @Column({ name: 'raw_content', type: 'text' })
  rawContent!: string;

  @Column({ name: 'generated_text', type: 'text', nullable: true })
  generatedText: string | null = null;

  @Column({ name: 'image_url', type: 'varchar', nullable: true })
  imageUrl: string | null = null;

  @Column({ name: 'image_prompt', type: 'text', nullable: true })
  imagePrompt: string | null = null;

  @Column({ name: 'system_note', type: 'text', nullable: true })
  systemNote: string | null = null;

  @Column({ name: 'created_by', type: 'varchar', length: 32, default: 'automated' })
  createdBy = 'automated';

  @Column({ name: 'sources', type: 'jsonb', default: () => "'[]'" })
  sources: JsonValue[] = [];

  @Column({
    name: 'status',
    type: 'enum',
    enum: PostStatus,
    enumName: 'post_status_enum',
  })
  status!: PostStatus;

  @Column({
    name: 'scorer_score',
    type: 'decimal',
    precision: 4,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  scorerScore: number | null = null;

  @Column({ name: 'scorer_recommendation', type: 'varchar', nullable: true })
  scorerRecommendation: string | null = null;

  @Column({ name: 'scorer_dimensions', type: 'jsonb', nullable: true })
  scorerDimensions: JsonObject | null = null;

  @Column({ name: 'scorer_reasoning', type: 'text', nullable: true })
  scorerReasoning: string | null = null;

  @Column({ name: 'scorer_improvement', type: 'text', nullable: true })
  scorerImprovement: string | null = null;

  @Column({
    name: 'suggested_for_groups',
    type: 'boolean',
    default: false,
  })
  suggestedForGroups = false;

  @Index('UQ_posts_fb_post_id', { unique: true })
  @Column({ name: 'fb_post_id', type: 'varchar', nullable: true })
  fbPostId: string | null = null;

  @Column({
    name: 'fb_status',
    type: 'enum',
    enum: FacebookPostStatus,
    enumName: 'facebook_post_status_enum',
    nullable: true,
  })
  fbStatus: FacebookPostStatus | null = null;

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt: Date | null = null;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt: Date | null = null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => CommentEntity, (comment) => comment.post)
  comments!: CommentEntity[];

  @OneToMany(() => ApiUsageEntity, (apiUsage) => apiUsage.post)
  apiUsages!: ApiUsageEntity[];

  @OneToMany(() => PostAnalyticsEntity, (postAnalytics) => postAnalytics.post)
  analytics!: PostAnalyticsEntity[];

  @OneToMany(() => PostContentVersionEntity, (contentVersion) => contentVersion.post)
  contentVersions!: PostContentVersionEntity[];

  @OneToMany(() => PostImageEntity, (image) => image.post)
  images!: PostImageEntity[];

  @ApiPropertyOptional()
  contentVersionsCount?: number;

  @ApiPropertyOptional()
  imagesCount?: number;
}
