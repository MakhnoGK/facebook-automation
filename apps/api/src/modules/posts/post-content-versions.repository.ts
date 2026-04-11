import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PostContentVersionEntity } from './entities/post-content-version.entity';

@Injectable()
export class PostContentVersionsRepository extends Repository<PostContentVersionEntity> {
  constructor(@InjectDataSource() dataSource: DataSource) {
    super(PostContentVersionEntity, dataSource.createEntityManager());
  }

  async findAllByPostId(postId: number): Promise<PostContentVersionEntity[]> {
    return this.find({
      where: { postId },
      order: { createdAt: 'DESC' },
    });
  }

  async findActiveByPostId(postId: number): Promise<PostContentVersionEntity | null> {
    return this.findOne({
      where: { postId, isActive: true },
    });
  }

  async findByPostIdAndId(
    postId: number,
    id: string,
  ): Promise<PostContentVersionEntity | null> {
    return this.findOne({
      where: { postId, id },
    });
  }
}
