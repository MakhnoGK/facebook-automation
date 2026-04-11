import { BadRequestException } from '@nestjs/common';

export class ActivePostImageDeleteException extends BadRequestException {
  constructor(postId: number, imageId: string) {
    super(
      `Cannot delete active image ${imageId} for post with id ${postId}`,
    );
  }
}
