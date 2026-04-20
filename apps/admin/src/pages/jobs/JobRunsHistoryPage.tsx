import { useState } from 'react';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { RunStatusBadge } from '@/components/jobs/RunStatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useJobRunsQuery } from '@/hooks/useJobs';
import { formatDateTime, formatDurationMs } from '@/lib/formatters';
import type {
  JobRunStatus,
  JobTriggerSource,
  ListRunsFilters,
} from '@/types/jobs.types';

const STATUS_OPTIONS: { value: 'all' | JobRunStatus; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'queued', label: 'Queued' },
  { value: 'running', label: 'Running' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'timed_out', label: 'Timed out' },
];

const TRIGGER_OPTIONS: { value: 'all' | JobTriggerSource; label: string }[] = [
  { value: 'all', label: 'All triggers' },
  { value: 'cron', label: 'Cron' },
  { value: 'manual', label: 'Manual' },
  { value: 'chain', label: 'Chain' },
  { value: 'http', label: 'HTTP' },
];

export function JobRunsHistoryPage(): JSX.Element {
  const { name } = useParams<{ name: string }>();
  const decodedName = name ? decodeURIComponent(name) : null;
  const [statusFilter, setStatusFilter] = useState<'all' | JobRunStatus>('all');
  const [triggerFilter, setTriggerFilter] = useState<'all' | JobTriggerSource>(
    'all',
  );

  const filters: ListRunsFilters = {
    limit: 50,
    ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
    ...(triggerFilter !== 'all' ? { triggerSource: triggerFilter } : {}),
  };

  const { data: runs, isLoading, isError } = useJobRunsQuery(
    decodedName,
    filters,
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/jobs">
            <ArrowLeftIcon className="size-4" />
            All jobs
          </Link>
        </Button>
      </div>

      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">
          {decodedName} · run history
        </p>
        <p className="text-sm text-muted-foreground">
          Most recent runs of this job. Click any run to view step-by-step
          execution.
        </p>
      </div>

      <Card className="border bg-background">
        <CardContent className="py-3">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={statusFilter}
              onValueChange={(value) =>
                setStatusFilter(value as 'all' | JobRunStatus)
              }
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={triggerFilter}
              onValueChange={(value) =>
                setTriggerFilter(value as 'all' | JobTriggerSource)
              }
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRIGGER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <span className="ml-auto text-sm text-muted-foreground">
              {(runs ?? []).length} runs
            </span>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card className="border bg-background">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Started</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }, (_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 5 }, (__, col) => (
                      <TableCell key={col} className="py-3">
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && isError ? (
        <Card className="border border-red-200 bg-red-50">
          <CardContent className="py-4 text-sm text-red-800">
            Failed to load runs for this job.
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError && (runs ?? []).length === 0 ? (
        <Card className="border border-dashed bg-background">
          <CardContent className="flex min-h-[240px] flex-col items-center justify-center gap-2 text-center">
            <p className="text-base font-medium">No runs yet</p>
            <p className="text-sm text-muted-foreground">
              Trigger the job manually or wait for the next scheduled run.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError && (runs ?? []).length > 0 ? (
        <Card className="border bg-background">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Started</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(runs ?? []).map((run) => (
                  <TableRow key={run.id} className="cursor-pointer">
                    <TableCell>
                      <Link
                        to={`/jobs/${encodeURIComponent(run.jobName)}/runs/${run.id}`}
                        className="font-medium hover:underline"
                      >
                        {formatDateTime(run.startedAt ?? run.createdAt)}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {run.id.slice(0, 8)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <RunStatusBadge status={run.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {run.triggerSource}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDurationMs(run.durationMs)}
                    </TableCell>
                    <TableCell className="max-w-sm truncate text-sm text-red-700">
                      {run.error ?? '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
