import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { JobRunEntity } from './job-run.entity';

@Entity({ name: 'job_steps' })
@Index('idx_job_steps_run_id', ['jobRunId', 'stepOrder'])
export class JobStepEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'job_run_id', type: 'uuid' })
  jobRunId!: string;

  @ManyToOne(() => JobRunEntity, (jobRun) => jobRun.steps, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_run_id' })
  jobRun!: JobRunEntity;

  @Column({ name: 'step_name', type: 'varchar', length: 100 })
  stepName!: string;

  @Column({ name: 'step_order', type: 'smallint' })
  stepOrder!: number;

  @Column({ name: 'status', type: 'varchar', length: 20 })
  status!: string;

  @Column({ name: 'items_total', type: 'int', nullable: true })
  itemsTotal: number | null = null;

  @Column({ name: 'items_done', type: 'int', default: 0 })
  itemsDone = 0;

  @Column({ name: 'cursor', type: 'jsonb', nullable: true })
  cursor: Record<string, unknown> | null = null;

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date | null = null;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null = null;

  @Column({ name: 'error', type: 'text', nullable: true })
  error: string | null = null;
}
