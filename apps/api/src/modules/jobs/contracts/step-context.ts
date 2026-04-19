import type { Logger } from '@nestjs/common';
import type { StepCursor } from './step-cursor';

export interface StepContext {
  jobRunId: string;
  stepId: string;
  cursor: StepCursor | null;
  signal: AbortSignal;
  logger: Logger;
}
