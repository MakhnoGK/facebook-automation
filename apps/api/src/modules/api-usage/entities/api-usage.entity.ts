import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimalTransformer } from '../../../database/transformers/decimal.transformer';
import { PostEntity } from '../../../modules/posts/entities/post.entity';

export enum ApiProvider {
  ANTHROPIC = 'anthropic',
  OPENAI = 'openai',
}

export enum ApiUsageOperation {
  REWRITE = 'rewrite',
  SCORE = 'score',
  IMAGE = 'image',
  REPLY = 'reply',
  CLASSIFY = 'classify',
}

@Entity({ name: 'api_usage' })
@Index('IDX_api_usage_provider', ['provider'])
@Index('IDX_api_usage_created_at', ['createdAt'])
@Index('IDX_api_usage_workflow_run_id', ['workflowRunId'])
export class ApiUsageEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({
    name: 'provider',
    type: 'enum',
    enum: ApiProvider,
    enumName: 'api_provider_enum',
  })
  provider!: ApiProvider;

  @Column({ name: 'model', type: 'varchar' })
  model!: string;

  @Column({
    name: 'operation',
    type: 'enum',
    enum: ApiUsageOperation,
    enumName: 'api_usage_operation_enum',
  })
  operation!: ApiUsageOperation;

  @Column({ name: 'input_tokens', type: 'int', nullable: true })
  inputTokens: number | null = null;

  @Column({ name: 'output_tokens', type: 'int', nullable: true })
  outputTokens: number | null = null;

  @Column({
    name: 'cost_usd',
    type: 'decimal',
    precision: 10,
    scale: 6,
    transformer: decimalTransformer,
  })
  costUsd!: number;

  @Column({ name: 'post_id', type: 'int', nullable: true })
  postId: number | null = null;

  @ManyToOne(() => PostEntity, (post) => post.apiUsages, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'post_id' })
  post: PostEntity | null = null;

  @Column({ name: 'workflow_run_id', type: 'varchar', nullable: true })
  workflowRunId: string | null = null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
