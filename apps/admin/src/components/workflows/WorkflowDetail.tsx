import { useEffect, useState, type ReactNode } from 'react';
import { CopyIcon } from 'lucide-react';
import { toast } from 'sonner';
import {
  useCancelWorkflowMutation,
  useResumeWorkflowMutation,
  useWorkflowQuery,
} from '@/hooks/useWorkflows';
import type {
  WorkflowOperation,
  WorkflowOperationStatus,
  WorkflowRun,
  WorkflowRunStatus,
} from '@/types/workflow.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface WorkflowDetailProps {
  id: number | null;
  onClose: () => void;
}

const RUN_STATUS_BADGE_CLASS: Record<WorkflowRunStatus, string> = {
  running: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  partial_failure: 'bg-amber-100 text-amber-800',
  budget_paused: 'bg-yellow-100 text-yellow-800',
  error_paused: 'bg-yellow-100 text-yellow-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

const RUN_STATUS_LABEL: Record<WorkflowRunStatus, string> = {
  running: 'Running',
  completed: 'Completed',
  partial_failure: 'Partial failure',
  budget_paused: 'Budget paused',
  error_paused: 'Error paused',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

const OPERATION_STATUS_BADGE_CLASS: Record<WorkflowOperationStatus, string> = {
  running: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

const OPERATION_STATUS_LABEL: Record<WorkflowOperationStatus, string> = {
  running: 'Running',
  completed: 'Completed',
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

function formatTimestamp(value: string | null): string {
  if (!value) {
    return '—';
  }

  return new Date(value).toLocaleString();
}

function formatCost(costUsd: number | null): string {
  if (costUsd === null) {
    return '—';
  }

  return `$${costUsd.toFixed(4)}`;
}

function isCancellable(status: WorkflowRunStatus): boolean {
  return (
    status === 'running' ||
    status === 'budget_paused' ||
    status === 'error_paused'
  );
}

function isResumable(status: WorkflowRunStatus): boolean {
  return status === 'budget_paused' || status === 'error_paused';
}

interface DetailFieldProps {
  label: string;
  children: ReactNode;
}

function DetailField({ label, children }: DetailFieldProps) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div className="text-sm text-foreground">{children}</div>
    </div>
  );
}

interface OperationsTableProps {
  operations: WorkflowOperation[];
}

function OperationsTable({ operations }: OperationsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Operation</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead className="text-right">Cost</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {operations.map((operation) => (
          <TableRow key={operation.id}>
            <TableCell className="font-medium">{operation.operation}</TableCell>
            <TableCell>
              <Badge className={OPERATION_STATUS_BADGE_CLASS[operation.status]}>
                {OPERATION_STATUS_LABEL[operation.status]}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {formatDuration(operation.startedAt, operation.finishedAt)}
            </TableCell>
            <TableCell className="text-right text-muted-foreground">
              {formatCost(operation.costUsd)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

interface CancelInlineFormProps {
  runId: number;
  isPending: boolean;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}

function CancelInlineForm({
  runId,
  isPending,
  onSubmit,
  onClose,
}: CancelInlineFormProps) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    setReason('');
  }, [runId]);

  function handleSubmit() {
    const trimmed = reason.trim();
    if (trimmed.length === 0) {
      return;
    }

    onSubmit(trimmed);
  }

  return (
    <div className="space-y-2 rounded-md border border-border bg-muted/40 p-3">
      <p className="text-sm font-medium">Cancel workflow</p>
      <p className="text-xs text-muted-foreground">
        Provide a reason for cancelling this run.
      </p>
      <Input
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="Reason"
        autoFocus
      />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onClose} disabled={isPending}>
          Back
        </Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={handleSubmit}
          disabled={isPending || reason.trim().length === 0}
        >
          {isPending ? 'Cancelling…' : 'Confirm cancel'}
        </Button>
      </div>
    </div>
  );
}

interface ResumeTokenDisplayProps {
  resumeToken: string;
}

function ResumeTokenDisplay({ resumeToken }: ResumeTokenDisplayProps) {
  function handleCopy() {
    navigator.clipboard.writeText(resumeToken).then(
      () => {
        toast.success('Resume token copied');
      },
      () => {
        toast.error('Failed to copy resume token');
      },
    );
  }

  return (
    <div className="space-y-2 rounded-md border border-border bg-muted/40 p-3">
      <p className="text-sm font-medium">Resume token</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 break-all rounded bg-background px-2 py-1 text-xs">
          {resumeToken}
        </code>
        <Button size="icon-sm" variant="outline" onClick={handleCopy}>
          <CopyIcon />
          <span className="sr-only">Copy resume token</span>
        </Button>
      </div>
    </div>
  );
}

interface WorkflowDetailContentProps {
  run: WorkflowRun;
}

function WorkflowDetailContent({ run }: WorkflowDetailContentProps) {
  const [isCancelling, setIsCancelling] = useState(false);
  const [issuedResumeToken, setIssuedResumeToken] = useState<string | null>(null);
  const cancelMutation = useCancelWorkflowMutation();
  const resumeMutation = useResumeWorkflowMutation();

  useEffect(() => {
    setIsCancelling(false);
    setIssuedResumeToken(null);
  }, [run.id]);

  function handleCancel(reason: string) {
    cancelMutation.mutate(
      { id: run.id, reason },
      {
        onSuccess: () => {
          setIsCancelling(false);
        },
      },
    );
  }

  function handleResume() {
    resumeMutation.mutate(run.id, {
      onSuccess: (result) => {
        setIssuedResumeToken(result.resumeToken);
      },
    });
  }

  const showCancelButton = isCancellable(run.status);
  const showResumeButton = isResumable(run.status);
  const operations = run.operations ?? [];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <DetailField label="Run ID">
          <code className="break-all text-xs">{run.runId}</code>
        </DetailField>
        <DetailField label="Workflow">{run.workflowName}</DetailField>
        <DetailField label="Status">
          <Badge className={RUN_STATUS_BADGE_CLASS[run.status]}>
            {RUN_STATUS_LABEL[run.status]}
          </Badge>
        </DetailField>
        <DetailField label="Started">{formatTimestamp(run.startedAt)}</DetailField>
        <DetailField label="Finished">{formatTimestamp(run.finishedAt)}</DetailField>
        <DetailField label="Cancel reason">{run.cancelReason ?? '—'}</DetailField>
        <DetailField label="Resume token">
          {run.resumeToken ? (
            <code className="break-all text-xs">{run.resumeToken}</code>
          ) : (
            '—'
          )}
        </DetailField>
      </div>

      {showCancelButton || showResumeButton ? (
        <>
          <Separator />
          <div className="space-y-3">
            {showResumeButton && !issuedResumeToken ? (
              <Button
                variant="outline"
                onClick={handleResume}
                disabled={resumeMutation.isPending}
              >
                {resumeMutation.isPending ? 'Issuing token…' : 'Resume workflow'}
              </Button>
            ) : null}

            {issuedResumeToken ? (
              <ResumeTokenDisplay resumeToken={issuedResumeToken} />
            ) : null}

            {showCancelButton && !isCancelling ? (
              <Button
                variant="destructive"
                onClick={() => setIsCancelling(true)}
                disabled={cancelMutation.isPending}
              >
                Cancel workflow
              </Button>
            ) : null}

            {showCancelButton && isCancelling ? (
              <CancelInlineForm
                runId={run.id}
                isPending={cancelMutation.isPending}
                onSubmit={handleCancel}
                onClose={() => setIsCancelling(false)}
              />
            ) : null}
          </div>
        </>
      ) : null}

      {operations.length > 0 ? (
        <>
          <Separator />
          <div className="space-y-3">
            <p className="text-sm font-medium">Operations</p>
            <OperationsTable operations={operations} />
          </div>
        </>
      ) : null}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-4 w-64" />
      <Skeleton className="h-4 w-56" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export function WorkflowDetail({ id, onClose }: WorkflowDetailProps) {
  const workflowQuery = useWorkflowQuery(id);

  return (
    <Sheet open={id !== null} onOpenChange={(open) => (open ? null : onClose())}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Workflow run</SheetTitle>
          <SheetDescription>
            Inspect operations and recover from failures.
          </SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-6">
          {workflowQuery.isLoading || !workflowQuery.data ? (
            workflowQuery.isError ? (
              <p className="text-sm text-red-700">
                Failed to load workflow run.
              </p>
            ) : (
              <LoadingSkeleton />
            )
          ) : (
            <WorkflowDetailContent run={workflowQuery.data} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
