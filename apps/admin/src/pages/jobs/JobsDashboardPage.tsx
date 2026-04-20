import { ListChecksIcon, PlayIcon, SnowflakeIcon, SunIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useFreezeJobMutation,
  useJobsQuery,
  useRunJobMutation,
  useUnfreezeJobMutation,
} from '@/hooks/useJobs';
import { formatDateTime, formatDurationMs, formatRelative } from '@/lib/formatters';
import type { JobSummary } from '@/types/jobs.types';

function LoadingRows() {
  return (
    <Card className="border bg-background">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Schedule</TableHead>
              <TableHead>Next run</TableHead>
              <TableHead>Last run</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 4 }, (_, index) => (
              <TableRow key={index}>
                {Array.from({ length: 6 }, (__, col) => (
                  <TableCell key={col} className="py-3">
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

interface JobActionsProps {
  job: JobSummary;
}

function JobActions({ job }: JobActionsProps): JSX.Element {
  const runMutation = useRunJobMutation(job.name);
  const freezeMutation = useFreezeJobMutation(job.name);
  const unfreezeMutation = useUnfreezeJobMutation(job.name);

  const isBusy =
    runMutation.isPending ||
    freezeMutation.isPending ||
    unfreezeMutation.isPending;

  return (
    <div className="flex items-center justify-end gap-2">
      <Button
        size="sm"
        variant="outline"
        disabled={!job.actions.canRunNow || isBusy}
        onClick={() => runMutation.mutate(undefined)}
      >
        <PlayIcon className="size-3.5" />
        Run now
      </Button>
      {job.actions.canFreeze ? (
        <Button
          size="sm"
          variant="outline"
          disabled={isBusy}
          onClick={() => freezeMutation.mutate()}
        >
          <SnowflakeIcon className="size-3.5" />
          Freeze
        </Button>
      ) : null}
      {job.actions.canUnfreeze ? (
        <Button
          size="sm"
          variant="outline"
          disabled={isBusy}
          onClick={() => unfreezeMutation.mutate()}
        >
          <SunIcon className="size-3.5" />
          Unfreeze
        </Button>
      ) : null}
      <Button size="sm" variant="ghost" asChild>
        <Link to={`/jobs/${encodeURIComponent(job.name)}/runs`}>
          <ListChecksIcon className="size-3.5" />
          History
        </Link>
      </Button>
    </div>
  );
}

export function JobsDashboardPage(): JSX.Element {
  const { data: jobs, isLoading, isError } = useJobsQuery();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">Jobs runtime</p>
        <p className="text-sm text-muted-foreground">
          Scheduled background jobs managed by the NestJS orchestrator. Polls
          every 5 seconds.
        </p>
      </div>

      {isLoading ? <LoadingRows /> : null}

      {!isLoading && isError ? (
        <Card className="border border-red-200 bg-red-50">
          <CardContent className="py-4 text-sm text-red-800">
            Failed to load jobs. Refresh the page and try again.
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError && (jobs ?? []).length === 0 ? (
        <Card className="border border-dashed bg-background">
          <CardContent className="flex min-h-[240px] flex-col items-center justify-center gap-2 text-center">
            <p className="text-base font-medium">No jobs registered</p>
            <p className="text-sm text-muted-foreground">
              Scheduled jobs will appear once the orchestrator registers them.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !isError && (jobs ?? []).length > 0 ? (
        <Card className="border bg-background">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Next run</TableHead>
                  <TableHead>Last run</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(jobs ?? []).map((job) => (
                  <TableRow key={job.name}>
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <Link
                          to={`/jobs/${encodeURIComponent(job.name)}/runs`}
                          className="hover:underline"
                        >
                          {job.name}
                        </Link>
                        {job.timeoutMs ? (
                          <span className="text-xs text-muted-foreground">
                            Timeout: {formatDurationMs(job.timeoutMs)}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <JobStatusBadge status={job.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {job.cronExpression ? (
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                          {job.cronExpression}
                        </code>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="flex flex-col">
                        <span>{formatDateTime(job.nextRunAt)}</span>
                        {job.nextRunAt ? (
                          <span className="text-xs">
                            {formatRelative(job.nextRunAt)}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {job.lastRun ? (
                        <div className="flex flex-col">
                          <span>{formatDateTime(job.lastRun.startedAt)}</span>
                          <span className="text-xs">
                            {job.lastRun.status} ·{' '}
                            {formatDurationMs(job.lastRun.durationMs)}
                          </span>
                        </div>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <JobActions job={job} />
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
