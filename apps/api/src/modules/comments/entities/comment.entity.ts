import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CommentCategory, CommentStatus } from '@facebook-automation/shared';
import { decimalTransformer } from '../../../database/transformers/decimal.transformer';
import { PostEntity } from '../../../modules/posts/entities/post.entity';

@Entity({ name: 'comments' })
@Index('IDX_comments_status', ['status'])
@Index('IDX_comments_category', ['category'])
@Index('IDX_comments_post_id', ['postId'])
export class CommentEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'fb_comment_id', type: 'varchar', unique: true })
  fbCommentId!: string;

  @Column({ name: 'post_id', type: 'int' })
  postId!: number;

  @ManyToOne(() => PostEntity, (post) => post.comments, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'post_id' })
  post!: PostEntity;

  @Column({ name: 'author_name', type: 'varchar' })
  authorName!: string;

  @Column({ name: 'author_fb_id', type: 'varchar' })
  authorFbId!: string;

  @Column({ name: 'content', type: 'text' })
  content!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: CommentStatus,
    enumName: 'comment_status_enum',
  })
  status!: CommentStatus;

  @Column({
    name: 'category',
    type: 'enum',
    enum: CommentCategory,
    enumName: 'comment_category_enum',
  })
  category!: CommentCategory;

  @Column({
    name: 'category_confidence',
    type: 'decimal',
    precision: 4,
    scale: 3,
    nullable: true,
    transformer: decimalTransformer,
  })
  categoryConfidence: number | null = null;

  @Column({ name: 'category_reason', type: 'varchar', nullable: true })
  categoryReason: string | null = null;

  @Column({ name: 'draft_reply', type: 'text', nullable: true })
  draftReply: string | null = null;

  @Column({ name: 'fb_reply_id', type: 'varchar', nullable: true })
  fbReplyId: string | null = null;

  @Column({ name: 'replied_at', type: 'timestamptz', nullable: true })
  repliedAt: Date | null = null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'fb_created_at', type: 'timestamptz' })
  fbCreatedAt!: Date;
}
