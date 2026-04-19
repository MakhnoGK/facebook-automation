import { NotFoundException } from '@nestjs/common';

export class JobDefinitionNotFoundException extends NotFoundException {
  constructor(jobName: string) {
    super(`Job "${jobName}" was not found`);
  }
}
