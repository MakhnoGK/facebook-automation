import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { JsonObject } from '../../../database/types/json.types';
import { PostEntity } from './post.entity';

export enum PostContentVersionCreatedBy {
  AUTOMATED = 'automated',
  MANUAL_REGENERATION = 'manual_regeneration',
  SCORER_IMPROVEMENT = 'scorer_improvement',
}

@Entity({ name: 'post_content_versions' })
export class PostContentVersionEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'post_id', type: 'integer' })
  postId!: number;

  @Column({ name: 'text_content', type: 'text' })
  textContent!: string;

  @Column({ name: 'image_prompt', type: 'text', nullable: true })
  imagePrompt: string | null = null;

  @Column({ name: 'score', type: 'jsonb', nullable: true })
  score: JsonObject | null = null;

  @Column({ name: 'scorer_suggestions', type: 'text', nullable: true })
  scorerSuggestions: string | null = null;

  @Column({ name: 'created_by', type: 'varchar', length: 32 })
  createdBy!: PostContentVersionCreatedBy;

  @Column({ name: 'is_active', type: 'boolean', default: false })
  isActive = false;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => PostEntity, (post) => post.contentVersions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'post_id' })
  post!: PostEntity;
}
