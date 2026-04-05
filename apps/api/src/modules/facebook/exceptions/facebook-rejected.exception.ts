import { BadRequestException } from '@nestjs/common';

export class FacebookRejectedException extends BadRequestException {
  constructor(message: string) {
    super(`Facebook rejected post: ${message}`);
  }
}
