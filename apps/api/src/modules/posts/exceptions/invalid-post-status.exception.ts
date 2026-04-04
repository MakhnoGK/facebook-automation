import { BadRequestException } from '@nestjs/common';

export class InvalidPostStatusException extends BadRequestException {
  constructor(message: string) {
    super(message);
  }
}
