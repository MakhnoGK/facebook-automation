import { useState } from 'react';
import { ShieldAlertIcon } from 'lucide-react';
import { WorkflowDetail } from '@/components/workflows/WorkflowDetail';
import { WorkflowRunRow } from '@/components/workflows/WorkflowRunRow';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useWorkflowsQuery } from '@/hooks/useWorkflows';
import type { WorkflowRun, WorkflowRunStatus } from '@/types/workflow.types';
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

type IncidentTab = 'all' | 'running' | 'paused' | 'failed' | 'cancelled';

function getQueryStatus(tab: IncidentTab): WorkflowRunStatus | undefined {
  if (tab === 'running') {
    return 'running';
  }

  if (tab === 'cancelled') {
    return 'cancelled';
  }

  return undefined;
}

function getVisibleRuns(tab: IncidentTab, runs: WorkflowRun[]): WorkflowRun[] {
  if (tab === 'paused') {
    return runs.filter(
      (run) =>
        run.status === 'budget_paused' || run.status === 'error_paused',
    );
  }

  if (tab === 'failed') {
    return runs.filter(
      (run) => run.status === 'failed' || run.status === 'partial_failure',
    );
  }

  return runs;
}

function LoadingRows() {
  return (
    <Card className="border bg-background">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Workflow</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Started</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }, (_, index) => (
              <TableRow key={index}>
                <TableCell className="py-3">
                  <Skeleton className="h-4 w-40" />
                </TableCell>
                <TableCell className="py-3">
                  <Skeleton className="h-5 w-24 rounded-full" />
                </TableCell>
                <TableCell className="py-3">
                  <Skeleton className="h-4 w-36" />
                </TableCell>
                <TableCell className="py-3">
                  <Skeleton className="h-4 w-16" />
                </TableCell>
                <TableCell className="py-3 text-right">
                  <Skeleton className="ml-auto h-7 w-20" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function IncidentsPage() {
  const [tab, setTab] = useState<IncidentTab>('all');
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<number | null>(null);
  const workflowsQuery = useWorkflowsQuery(getQueryStatus(tab));
  const visibleRuns = getVisibleRuns(tab, workflowsQuery.data ?? []);

  return (
    <>
      <div className="space-y-6">
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">Workflow incidents</p>
          <p className="text-sm text-muted-foreground">
            Review paused, failed, and cancelled workflow runs.
          </p>
        </div>

        <Card className="border bg-background">
          <CardContent className="py-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Tabs
                value={tab}
                onValueChange={(value) => setTab(value as IncidentTab)}
              >
                <TabsList className="bg-muted p-1">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="running">Running</TabsTrigger>
                  <TabsTrigger value="paused">Paused</TabsTrigger>
                  <TabsTrigger value="failed">Failed</TabsTrigger>
                  <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="text-sm text-muted-foreground sm:ml-auto">
                {visibleRuns.length} runs
              </div>
            </div>
          </CardContent>
        </Card>

        {workflowsQuery.isLoading ? <LoadingRows /> : null}

        {!workflowsQuery.isLoading && workflowsQuery.isError ? (
          <Card className="border border-red-200 bg-red-50">
            <CardContent className="py-4 text-sm text-red-800">
              Failed to load workflow incidents. Refresh the page and try again.
            </CardContent>
          </Card>
        ) : null}

        {!workflowsQuery.isLoading &&
        !workflowsQuery.isError &&
        visibleRuns.length === 0 ? (
          <Card className="border border-dashed bg-background">
            <CardContent className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
              <div className="rounded-full bg-muted p-4 text-muted-foreground">
                <ShieldAlertIcon className="size-6" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">No workflow incidents</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Paused, failed, and cancelled runs will appear here.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {!workflowsQuery.isLoading &&
        !workflowsQuery.isError &&
        visibleRuns.length > 0 ? (
          <Card className="border bg-background">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Workflow</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Started</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleRuns.map((run) => (
                    <WorkflowRunRow
                      key={run.id}
                      run={run}
                      onClick={() => setSelectedWorkflowId(run.id)}
                    />
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <WorkflowDetail
        id={selectedWorkflowId}
        onClose={() => setSelectedWorkflowId(null)}
      />
    </>
  );
}
