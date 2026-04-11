import { ConflictException } from '@nestjs/common';
import type { WorkflowRunStatus } from '@facebook-automation/shared';

export class InvalidWorkflowStatusException extends ConflictException {
  constructor(status: WorkflowRunStatus) {
    super(`Cannot perform action on workflow run with status: ${status}`);
  }
}
