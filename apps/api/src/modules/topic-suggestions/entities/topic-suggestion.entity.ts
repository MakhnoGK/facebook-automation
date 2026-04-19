import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PostEntity } from '../../posts/entities/post.entity';
import { JobRunEntity } from '../../jobs/entities/job-run.entity';
import { TopicCategory } from '../../topic-categories/entities/topic-category.entity';
import { WorkflowRunEntity } from '../../workflows/entities/workflow-run.entity';

export enum TopicSuggestionStatus {
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
  GENERATED = 'generated',
}

export interface TopicSuggestionSource {
  url: string;
  title: string;
  publishedAt?: string;
}

@Entity({ name: 'topic_suggestions' })
export class TopicSuggestion {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'category_id', type: 'uuid' })
  categoryId!: string;

  @ManyToOne(() => TopicCategory, (topicCategory) => topicCategory.suggestions, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'category_id' })
  category!: TopicCategory;

  @Column({ name: 'title_uk', type: 'varchar', length: 300 })
  titleUk!: string;

  @Column({ name: 'summary_uk', type: 'text' })
  summaryUk!: string;

  @Column({ name: 'sources', type: 'jsonb', default: () => "'[]'" })
  sources: TopicSuggestionSource[] = [];

  @Column({ name: 'ai_reasoning', type: 'text', nullable: true })
  aiReasoning: string | null = null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: TopicSuggestionStatus,
    enumName: 'topic_suggestion_status',
    default: TopicSuggestionStatus.PENDING_APPROVAL,
  })
  status = TopicSuggestionStatus.PENDING_APPROVAL;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string | null = null;

  @Column({ name: 'rejected_by', type: 'varchar', length: 100, nullable: true })
  rejectedBy: string | null = null;

  @Column({ name: 'rejected_at', type: 'timestamptz', nullable: true })
  rejectedAt: Date | null = null;

  @Column({ name: 'approved_by', type: 'varchar', length: 100, nullable: true })
  approvedBy: string | null = null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt: Date | null = null;

  @Column({ name: 'generated_post_id', type: 'int', nullable: true })
  generatedPostId: number | null = null;

  @Column({ name: 'last_generation_error', type: 'text', nullable: true })
  lastGenerationError: string | null = null;

  @Column({ name: 'generation_attempt_count', type: 'int', default: 0 })
  generationAttemptCount = 0;

  @ManyToOne(() => PostEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'generated_post_id' })
  generatedPost: PostEntity | null = null;

  @Column({ name: 'embedding', type: 'vector', length: 1536, nullable: true })
  embedding: number[] | null = null;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ name: 'workflow_run_id', type: 'int', nullable: true })
  workflowRunId: number | null = null;

  @ManyToOne(() => WorkflowRunEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'workflow_run_id' })
  workflowRun: WorkflowRunEntity | null = null;

  @Column({ name: 'job_run_id', type: 'uuid', nullable: true })
  jobRunId?: string | null = null;

  @ManyToOne(() => JobRunEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'job_run_id' })
  jobRun?: JobRunEntity | null = null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
