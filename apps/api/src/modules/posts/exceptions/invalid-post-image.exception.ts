import { BadRequestException } from '@nestjs/common';

export class InvalidPostImageException extends BadRequestException {
  constructor(message: string) {
    super(message);
  }
}
