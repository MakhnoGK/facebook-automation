import { useState } from 'react';
import { ArrowLeftIcon, BanIcon } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { RunStatusBadge } from '@/components/jobs/RunStatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  useCancelRunMutation,
  useJobRunDetailQuery,
} from '@/hooks/useJobs';
import { formatDateTime, formatDurationMs } from '@/lib/formatters';
import type { JobRunDetail, JobStep } from '@/types/jobs.types';

function StepProgressBar({ step }: { step: JobStep }): JSX.Element {
  const total = step.itemsTotal ?? 0;
  const done = step.itemsDone ?? 0;
  const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {done} / {total || '—'} items
        </span>
        {total > 0 ? <span>{percent}%</span> : null}
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-blue-500 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

interface CancelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
  isPending: boolean;
}

function CancelDialog({
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: CancelDialogProps): JSX.Element {
  const [reason, setReason] = useState('');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel run?</DialogTitle>
          <DialogDescription>
            Provide a short reason for the cancellation. The run will be stopped
            as soon as possible.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          placeholder="Reason for cancellation"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
        />
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Keep running
          </Button>
          <Button
            variant="destructive"
            disabled={!reason.trim() || isPending}
            onClick={() => onConfirm(reason.trim())}
          >
            Cancel run
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RunHeader({ run }: { run: JobRunDetail }): JSX.Element {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">
          {run.jobName} · run {run.id.slice(0, 8)}
        </p>
        <p className="text-sm text-muted-foreground">
          Triggered by {run.triggerSource} · started{' '}
          {formatDateTime(run.startedAt)}
        </p>
      </div>
      <RunStatusBadge status={run.status} />
    </div>
  );
}

function RunMetadataCard({ run }: { run: JobRunDetail }): JSX.Element {
  const rows: { label: string; value: string | JSX.Element }[] = [
    { label: 'Started', value: formatDateTime(run.startedAt) },
    { label: 'Finished', value: formatDateTime(run.finishedAt) },
    { label: 'Duration', value: formatDurationMs(run.durationMs) },
    { label: 'Timeout at', value: formatDateTime(run.timeoutAt) },
    { label: 'Trigger', value: run.triggerSource },
  ];
  if (run.parentRun) {
    rows.push({
      label: 'Parent run',
      value: (
        <Link
          to={`/jobs/${encodeURIComponent(run.parentRun.jobName)}/runs/${run.parentRun.id}`}
          className="text-blue-600 hover:underline"
        >
          {run.parentRun.jobName} · {run.parentRun.id.slice(0, 8)}
        </Link>
      ),
    });
  }

  return (
    <Card className="border bg-background">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Run details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <span className="text-muted-foreground">{row.label}</span>
            <span className="text-foreground">{row.value}</span>
          </div>
        ))}
        {run.isResumeCandidate ? (
          <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            This run has a resume candidate step. Resume action is not yet
            exposed in the UI.
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function StepsCard({ run }: { run: JobRunDetail }): JSX.Element {
  return (
    <Card className="border bg-background">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Steps</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {run.steps.length === 0 ? (
          <p className="text-sm text-muted-foreground">No steps recorded.</p>
        ) : null}
        {run.steps.map((step) => (
          <div key={step.id} className="space-y-2 rounded-md border p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">
                  {step.stepOrder + 1}. {step.stepName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(step.startedAt)} ·{' '}
                  {formatDurationMs(step.durationMs)}
                </p>
              </div>
              <RunStatusBadge status={step.status} />
            </div>
            <StepProgressBar step={step} />
            {step.error ? (
              <p className="rounded bg-red-50 px-2 py-1 text-xs text-red-700">
                {step.error}
              </p>
            ) : null}
            {step.cursor ? (
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer">Cursor</summary>
                <pre className="mt-1 overflow-x-auto rounded bg-muted p-2">
                  {JSON.stringify(step.cursor, null, 2)}
                </pre>
              </details>
            ) : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ChildRunsCard({ run }: { run: JobRunDetail }): JSX.Element | null {
  if (run.childRuns.length === 0) {
    return null;
  }

  return (
    <Card className="border bg-background">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Child runs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {run.childRuns.map((child) => (
          <Link
            key={child.id}
            to={`/jobs/${encodeURIComponent(child.jobName)}/runs/${child.id}`}
            className="flex items-center justify-between rounded-md border px-3 py-2 text-sm hover:bg-muted"
          >
            <div className="flex flex-col">
              <span className="font-medium">{child.jobName}</span>
              <span className="text-xs text-muted-foreground">
                {child.triggerSource} · {formatDateTime(child.createdAt)}
              </span>
            </div>
            <RunStatusBadge status={child.status} />
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

function OutputCard({ run }: { run: JobRunDetail }): JSX.Element | null {
  if (!run.output && !run.error) {
    return null;
  }

  return (
    <Card className="border bg-background">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Output</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {run.error ? (
          <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {run.error}
          </div>
        ) : null}
        {run.output ? (
          <pre className="overflow-x-auto rounded bg-muted p-3 text-xs">
            {JSON.stringify(run.output, null, 2)}
          </pre>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function JobRunDetailPage(): JSX.Element {
  const { name, runId } = useParams<{ name: string; runId: string }>();
  const decodedName = name ? decodeURIComponent(name) : null;
  const [cancelOpen, setCancelOpen] = useState(false);
  const cancelMutation = useCancelRunMutation(decodedName ?? '');
  const { data: run, isLoading, isError } = useJobRunDetailQuery(
    decodedName,
    runId ?? null,
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to={`/jobs/${encodeURIComponent(decodedName ?? '')}/runs`}>
            <ArrowLeftIcon className="size-4" />
            Back to runs
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : null}

      {!isLoading && isError ? (
        <Card className="border border-red-200 bg-red-50">
          <CardContent className="py-4 text-sm text-red-800">
            Failed to load run details.
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError && run ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1">
              <RunHeader run={run} />
            </div>
            {run.isCancellable ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCancelOpen(true)}
                disabled={cancelMutation.isPending}
              >
                <BanIcon className="size-3.5" />
                Cancel run
              </Button>
            ) : null}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <RunMetadataCard run={run} />
            <ChildRunsCard run={run} />
          </div>

          <StepsCard run={run} />
          <OutputCard run={run} />

          <CancelDialog
            open={cancelOpen}
            onOpenChange={setCancelOpen}
            isPending={cancelMutation.isPending}
            onConfirm={(reason) => {
              cancelMutation.mutate(
                { runId: run.id, reason },
                {
                  onSuccess: () => {
                    setCancelOpen(false);
                  },
                },
              );
            }}
          />
        </>
      ) : null}
    </div>
  );
}
