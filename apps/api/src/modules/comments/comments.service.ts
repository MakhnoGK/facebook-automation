import { Injectable, NotImplementedException } from '@nestjs/common';
import { CommentsRepository } from './comments.repository';
import type { CommentEntity } from './entities/comment.entity';

@Injectable()
export class CommentsService {
  constructor(private readonly commentsRepository: CommentsRepository) {}

  async listComments(): Promise<CommentEntity[]> {
    void this.commentsRepository;
    throw new NotImplementedException(
      'CommentsService.listComments is not implemented yet.',
    );
  }

  async getCommentById(id: number): Promise<CommentEntity | null> {
    void this.commentsRepository;
    void id;
    throw new NotImplementedException(
      'CommentsService.getCommentById is not implemented yet.',
    );
  }
}
