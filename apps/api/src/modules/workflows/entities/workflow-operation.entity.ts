import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { WorkflowOperationStatus } from '@facebook-automation/shared';
import { decimalTransformer } from '../../../database/transformers/decimal.transformer';
import type { JsonObject } from '../../../database/types/json.types';
import { WorkflowRunEntity } from '../../../modules/workflows/entities/workflow-run.entity';

@Entity({ name: 'workflow_operations' })
export class WorkflowOperationEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'workflow_run_id', type: 'int' })
  workflowRunId!: number;

  @ManyToOne(() => WorkflowRunEntity, (run) => run.operations, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workflow_run_id' })
  run!: WorkflowRunEntity;

  @Column({ name: 'operation', type: 'varchar' })
  operation!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: WorkflowOperationStatus,
    enumName: 'workflow_operation_status_enum',
  })
  status!: WorkflowOperationStatus;

  @Column({ name: 'input_snapshot', type: 'jsonb', nullable: true })
  inputSnapshot: JsonObject | null = null;

  @Column({ name: 'output_snapshot', type: 'jsonb', nullable: true })
  outputSnapshot: JsonObject | null = null;

  @Column({ name: 'error_details', type: 'jsonb', nullable: true })
  errorDetails: JsonObject | null = null;

  @Column({
    name: 'cost_usd',
    type: 'decimal',
    precision: 10,
    scale: 6,
    nullable: true,
    transformer: decimalTransformer,
  })
  costUsd: number | null = null;

  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt!: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null = null;
}
