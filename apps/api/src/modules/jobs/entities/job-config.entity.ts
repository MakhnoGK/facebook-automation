import {
  Column,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'jobs_config' })
export class JobConfigEntity {
  @PrimaryColumn({ name: 'name', type: 'varchar', length: 100 })
  name!: string;

  @Column({ name: 'enabled', type: 'boolean', default: true })
  enabled = true;

  @Column({ name: 'frozen', type: 'boolean', default: false })
  frozen = false;

  @Column({ name: 'cron_expression', type: 'varchar', length: 100, nullable: true })
  cronExpression: string | null = null;

  @Column({ name: 'timeout_ms', type: 'int', nullable: true })
  timeoutMs: number | null = null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
