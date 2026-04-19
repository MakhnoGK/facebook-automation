import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'notification_logs' })
@Index('idx_notif_logs_event_date', ['eventKey', 'createdAt'])
@Index('idx_notif_logs_dedup', ['dedupKey'], {
  where: '"dedup_key" IS NOT NULL',
})
export class NotificationLogEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'event_key', type: 'varchar', length: 100 })
  eventKey!: string;

  @Column({ name: 'channel', type: 'varchar', length: 20 })
  channel!: string;

  @Column({ name: 'status', type: 'varchar', length: 20 })
  status!: string;

  @Column({ name: 'dedup_key', type: 'varchar', length: 200, nullable: true })
  dedupKey: string | null = null;

  @Column({ name: 'payload', type: 'jsonb', nullable: true })
  payload: Record<string, unknown> | null = null;

  @Column({ name: 'error', type: 'text', nullable: true })
  error: string | null = null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
