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
import { JobRunEntity } from '../../jobs/entities/job-run.entity';

@Entity({ name: 'ai_budget_records' })
@Index('idx_budget_provider_date', ['provider', 'createdAt'])
@Index('idx_budget_job_date', ['jobName', 'createdAt'])
export class AiBudgetRecordEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'provider', type: 'varchar', length: 50 })
  provider!: string;

  @Column({ name: 'model', type: 'varchar', length: 100, nullable: true })
  model: string | null = null;

  @Column({ name: 'tokens_input', type: 'int', nullable: true })
  tokensInput: number | null = null;

  @Column({ name: 'tokens_output', type: 'int', nullable: true })
  tokensOutput: number | null = null;

  @Column({ name: 'web_search_count', type: 'int', default: 0 })
  webSearchCount = 0;

  @Column({
    name: 'cost_usd',
    type: 'decimal',
    precision: 10,
    scale: 6,
    transformer: decimalTransformer,
  })
  costUsd!: number;

  @Column({ name: 'job_name', type: 'varchar', length: 100, nullable: true })
  jobName: string | null = null;

  @Column({ name: 'job_run_id', type: 'uuid', nullable: true })
  jobRunId: string | null = null;

  @ManyToOne(() => JobRunEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'job_run_id' })
  jobRun: JobRunEntity | null = null;

  @Column({ name: 'operation', type: 'varchar', length: 100, nullable: true })
  operation: string | null = null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
