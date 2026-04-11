import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PostImageEntity } from './entities/post-image.entity';

@Injectable()
export class PostImagesRepository extends Repository<PostImageEntity> {
  constructor(@InjectDataSource() dataSource: DataSource) {
    super(PostImageEntity, dataSource.createEntityManager());
  }

  async findAllByPostId(postId: number): Promise<PostImageEntity[]> {
    return this.find({
      where: { postId },
      order: { createdAt: 'DESC' },
    });
  }

  async findActiveByPostId(postId: number): Promise<PostImageEntity | null> {
    return this.findOne({
      where: { postId, isActive: true },
    });
  }

  async findByPostIdAndId(postId: number, id: string): Promise<PostImageEntity | null> {
    return this.findOne({
      where: { postId, id },
    });
  }
}
