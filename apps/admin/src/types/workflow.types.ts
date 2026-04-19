export type WorkflowRunStatus =
  | 'running'
  | 'completed'
  | 'partial_failure'
  | 'budget_paused'
  | 'error_paused'
  | 'failed'
  | 'cancelled';

export type WorkflowOperationStatus =
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface WorkflowOperation {
  id: number;
  operation: string;
  status: WorkflowOperationStatus;
  costUsd: number | null;
  startedAt: string;
  finishedAt: string | null;
  errorDetails: Record<string, unknown> | null;
}

export interface WorkflowRun {
  id: number;
  runId: string;
  workflowName: string;
  status: WorkflowRunStatus;
  startedAt: string;
  finishedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  resumeToken: string | null;
  context: Record<string, unknown> | null;
  operations?: WorkflowOperation[];
}
