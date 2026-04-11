import { NotFoundException } from '@nestjs/common';

export class PostImageNotFoundException extends NotFoundException {
  constructor(postId: number, imageId: string) {
    super(`Post image ${imageId} was not found for post with id ${postId}`);
  }
}
