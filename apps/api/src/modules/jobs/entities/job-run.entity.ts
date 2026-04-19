import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { JobStepEntity } from './job-step.entity';

@Entity({ name: 'job_runs' })
@Index('idx_job_runs_job_name_created', ['jobName', 'createdAt'])
@Index('idx_job_runs_status', ['status'], {
  where: `"status" IN ('running', 'queued')`,
})
export class JobRunEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'job_name', type: 'varchar', length: 100 })
  jobName!: string;

  @Column({ name: 'status', type: 'varchar', length: 20 })
  status!: string;

  @Column({ name: 'trigger_source', type: 'varchar', length: 20 })
  triggerSource!: string;

  @Column({ name: 'parent_run_id', type: 'uuid', nullable: true })
  parentRunId: string | null = null;

  @ManyToOne(() => JobRunEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parent_run_id' })
  parentRun: JobRunEntity | null = null;

  @OneToMany(() => JobStepEntity, (step) => step.jobRun)
  steps?: JobStepEntity[];

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date | null = null;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null = null;

  @Column({ name: 'timeout_at', type: 'timestamptz', nullable: true })
  timeoutAt: Date | null = null;

  @Column({ name: 'error', type: 'text', nullable: true })
  error: string | null = null;

  @Column({ name: 'output', type: 'jsonb', nullable: true })
  output: Record<string, unknown> | null = null;

  @Column({ name: 'bull_job_id', type: 'varchar', length: 100, nullable: true })
  bullJobId: string | null = null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
