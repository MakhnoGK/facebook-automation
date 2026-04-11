import { NotFoundException } from '@nestjs/common';

export class PostContentVersionNotFoundException extends NotFoundException {
  constructor(postId: number, versionId: string) {
    super(
      `Post content version ${versionId} was not found for post with id ${postId}`,
    );
  }
}
