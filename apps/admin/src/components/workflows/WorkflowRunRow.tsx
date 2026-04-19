import type { MouseEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import type { WorkflowRun, WorkflowRunStatus } from '@/types/workflow.types';

interface WorkflowRunRowProps {
  run: WorkflowRun;
  onClick: () => void;
}

const STATUS_BADGE_CLASS: Record<WorkflowRunStatus, string> = {
  running: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  partial_failure: 'bg-amber-100 text-amber-800',
  budget_paused: 'bg-yellow-100 text-yellow-800',
  error_paused: 'bg-yellow-100 text-yellow-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

const STATUS_LABEL: Record<WorkflowRunStatus, string> = {
  running: 'Running',
  completed: 'Completed',
  partial_failure: 'Partial failure',
  budget_paused: 'Budget paused',
  error_paused: 'Error paused',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

function formatDuration(startedAt: string, finishedAt: string | null): string {
  const start = new Date(startedAt).getTime();
  const end = finishedAt ? new Date(finishedAt).getTime() : Date.now();
  const totalSeconds = Math.max(0, Math.round((end - start) / 1000));

  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}m ${seconds}s`;
}

function formatStartedAt(startedAt: string): string {
  return new Date(startedAt).toLocaleString();
}

function isCancellable(status: WorkflowRunStatus): boolean {
  return (
    status === 'running' ||
    status === 'budget_paused' ||
    status === 'error_paused'
  );
}

export function WorkflowRunRow({ run, onClick }: WorkflowRunRowProps) {
  function handleCancelClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    onClick();
  }

  return (
    <TableRow onClick={onClick} className="cursor-pointer">
      <TableCell className="font-medium">{run.workflowName}</TableCell>
      <TableCell>
        <Badge className={STATUS_BADGE_CLASS[run.status]}>
          {STATUS_LABEL[run.status]}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground">
        {formatStartedAt(run.startedAt)}
      </TableCell>
      <TableCell className="text-muted-foreground">
        {formatDuration(run.startedAt, run.finishedAt)}
      </TableCell>
      <TableCell className="text-right">
        {isCancellable(run.status) ? (
          <Button size="sm" variant="outline" onClick={handleCancelClick}>
            Cancel
          </Button>
        ) : null}
      </TableCell>
    </TableRow>
  );
}
