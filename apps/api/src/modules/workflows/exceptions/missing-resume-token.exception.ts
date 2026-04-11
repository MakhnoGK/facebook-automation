import { UnprocessableEntityException } from '@nestjs/common';

export class MissingResumeTokenException extends UnprocessableEntityException {
  constructor(id: number) {
    super(`Workflow run ${id} has no resume token`);
  }
}
