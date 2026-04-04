import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { CommentsService } from './comments.service';
import type { CommentEntity } from './entities/comment.entity';

@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get()
  async listComments(): Promise<CommentEntity[]> {
    return this.commentsService.listComments();
  }

  @Get(':id')
  async getCommentById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<CommentEntity | null> {
    return this.commentsService.getCommentById(id);
  }
}
