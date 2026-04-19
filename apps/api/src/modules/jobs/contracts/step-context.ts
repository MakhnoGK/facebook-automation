import type { Logger } from '@nestjs/common';
import type { StepCursor } from './step-cursor';

export interface StepProgressUpdate {
  cursor?: StepCursor | null;
  itemsDone?: number;
  itemsTotal?: number | null;
}

export interface StepContext {
  jobRunId: string;
  stepId: string;
  cursor: StepCursor | null;
  signal: AbortSignal;
  logger: Logger;
  payload?: Record<string, unknown>;
  setItemsTotal(itemsTotal: number): Promise<void>;
  saveProgress(update: StepProgressUpdate): Promise<void>;
  setOutput(output: Record<string, unknown> | null): Promise<void>;
  mergeOutput(output: Record<string, unknown>): Promise<void>;
  throwIfCancelled(): Promise<void>;
}
