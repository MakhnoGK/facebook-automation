export interface StepCursor {
  lastProcessedIndex: number;
  lastProcessedId?: string;
  metadata?: Record<string, unknown>;
}
