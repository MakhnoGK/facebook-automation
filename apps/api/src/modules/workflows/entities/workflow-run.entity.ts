import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { WorkflowRunStatus } from '@facebook-automation/shared';
import type { JsonObject } from '../../../database/types/json.types';
import { WorkflowOperationEntity } from '../../../modules/workflows/entities/workflow-operation.entity';

@Entity({ name: 'workflow_runs' })
@Index('IDX_workflow_runs_status', ['status'])
export class WorkflowRunEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'run_id', type: 'varchar', unique: true })
  runId!: string;

  @Column({ name: 'workflow_name', type: 'varchar' })
  workflowName!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: WorkflowRunStatus,
    enumName: 'workflow_run_status_enum',
  })
  status!: WorkflowRunStatus;

  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt!: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null = null;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null = null;

  @Column({ name: 'cancel_reason', type: 'text', nullable: true })
  cancelReason: string | null = null;

  @Column({ name: 'resume_token', type: 'varchar', nullable: true, unique: true })
  resumeToken: string | null = null;

  @Column({ name: 'context', type: 'jsonb', nullable: true })
  context: JsonObject | null = null;

  @OneToMany(() => WorkflowOperationEntity, (operation) => operation.run)
  operations!: WorkflowOperationEntity[];
}
