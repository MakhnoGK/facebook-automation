import { NotFoundException } from '@nestjs/common';

export class JobRunNotFoundException extends NotFoundException {
  constructor(jobName: string, jobRunId: string) {
    super(`Run "${jobRunId}" for job "${jobName}" was not found`);
  }
}
