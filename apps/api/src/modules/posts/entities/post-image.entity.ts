import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PostEntity } from './post.entity';

export enum PostImageSource {
  GENERATED = 'generated',
  UPLOADED = 'uploaded',
}

@Entity({ name: 'post_images' })
export class PostImageEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'post_id', type: 'integer' })
  postId!: number;

  @Column({ name: 'url', type: 'text' })
  url!: string;

  @Column({ name: 'storage_path', type: 'text', nullable: true })
  storagePath: string | null = null;

  @Column({ name: 'prompt_used', type: 'text', nullable: true })
  promptUsed: string | null = null;

  @Column({ name: 'source', type: 'varchar', length: 32 })
  source!: PostImageSource;

  @Column({ name: 'is_active', type: 'boolean', default: false })
  isActive = false;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => PostEntity, (post) => post.images, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'post_id' })
  post!: PostEntity;
}
