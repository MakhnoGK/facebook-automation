import { Injectable, NotImplementedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CommentEntity } from './entities/comment.entity';

@Injectable()
export class CommentsRepository {
  constructor(
    @InjectRepository(CommentEntity)
    private readonly commentRepository: Repository<CommentEntity>,
  ) {}

  async findAll(): Promise<CommentEntity[]> {
    void this.commentRepository;
    throw new NotImplementedException(
      'CommentsRepository.findAll is not implemented yet.',
    );
  }

  async findById(id: number): Promise<CommentEntity | null> {
    void this.commentRepository;
    void id;
    throw new NotImplementedException(
      'CommentsRepository.findById is not implemented yet.',
    );
  }
}
