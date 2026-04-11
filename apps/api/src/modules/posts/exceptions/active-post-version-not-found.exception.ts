import { NotFoundException } from '@nestjs/common';

export class ActivePostVersionNotFoundException extends NotFoundException {
  constructor(postId: number) {
    super(`Active content version was not found for post with id ${postId}`);
  }
}
