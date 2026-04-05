import { NotFoundException } from '@nestjs/common';

export class WorkflowRunNotFoundException extends NotFoundException {
  constructor(runId: string) {
    super(`Workflow run with runId ${runId} was not found`);
  }
}
