import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimalTransformer } from '../../../database/transformers/decimal.transformer';
import { PostEntity } from '../../../modules/posts/entities/post.entity';

@Entity({ name: 'post_analytics' })
@Index('IDX_post_analytics_post_id', ['postId'])
@Index('IDX_post_analytics_collected_at', ['collectedAt'])
export class PostAnalyticsEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'post_id', type: 'int' })
  postId!: number;

  @ManyToOne(() => PostEntity, (post) => post.analytics, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'post_id' })
  post!: PostEntity;

  @Column({ name: 'collected_at', type: 'timestamptz' })
  collectedAt!: Date;

  @Column({ name: 'reach', type: 'int' })
  reach!: number;

  @Column({ name: 'impressions', type: 'int' })
  impressions!: number;

  @Column({ name: 'reactions', type: 'int' })
  reactions!: number;

  @Column({ name: 'reactions_like', type: 'int' })
  reactionsLike!: number;

  @Column({ name: 'reactions_love', type: 'int' })
  reactionsLove!: number;

  @Column({ name: 'reactions_wow', type: 'int' })
  reactionsWow!: number;

  @Column({ name: 'comments', type: 'int' })
  comments!: number;

  @Column({ name: 'shares', type: 'int' })
  shares!: number;

  @Column({
    name: 'engagement_rate',
    type: 'decimal',
    precision: 6,
    scale: 4,
    transformer: decimalTransformer,
  })
  engagementRate!: number;
}
