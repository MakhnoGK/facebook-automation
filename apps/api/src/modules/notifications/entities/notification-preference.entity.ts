import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'notification_preferences' })
export class NotificationPreferenceEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({
    name: 'event_key',
    type: 'varchar',
    length: 100,
    unique: true,
  })
  eventKey!: string;

  @Column({ name: 'enabled', type: 'boolean', default: true })
  enabled = true;

  @Column({ name: 'quiet_hours_from', type: 'smallint', nullable: true })
  quietHoursFrom: number | null = null;

  @Column({ name: 'quiet_hours_to', type: 'smallint', nullable: true })
  quietHoursTo: number | null = null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
