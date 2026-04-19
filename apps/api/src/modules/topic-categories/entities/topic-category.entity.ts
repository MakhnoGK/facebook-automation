import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TopicSuggestion } from '../../topic-suggestions/entities/topic-suggestion.entity';

@Entity({ name: 'topic_categories' })
export class TopicCategory {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'slug', type: 'varchar', length: 50, unique: true })
  slug!: string;

  @Column({ name: 'name_uk', type: 'varchar', length: 100 })
  nameUk!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description: string | null = null;

  @Column({ name: 'prompt_hints', type: 'text', nullable: true })
  promptHints: string | null = null;

  @Column({ name: 'enabled', type: 'boolean', default: true })
  enabled = true;

  @Column({
    name: 'suggestions_per_run',
    type: 'int',
    default: 4,
  })
  suggestionsPerRun = 4;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null = null;

  @OneToMany(() => TopicSuggestion, (topicSuggestion) => topicSuggestion.category)
  suggestions!: TopicSuggestion[];
}
