import { useMemo, useState } from 'react';
import { BudgetTimeseriesChart } from '@/components/budget/BudgetTimeseriesChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  useBudgetRecordsQuery,
  useBudgetSummaryQuery,
  useBudgetTimeseriesQuery,
} from '@/hooks/useBudget';
import {
  formatCurrencyPrecise,
  formatDateTime,
  formatPercentage,
  formatUsd,
} from '@/lib/formatters';
import type { BudgetProviderSummary } from '@/types/budget.types';

function ProviderCard({ provider }: { provider: BudgetProviderSummary }) {
  const utilization = provider.utilization;
  const percent = Math.min(100, Math.round(utilization * 100));
  const barColor =
    utilization >= 1
      ? 'bg-red-500'
      : utilization >= 0.8
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  return (
    <Card className="border bg-background">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium capitalize">
          {provider.provider}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-semibold">
            {formatUsd(provider.spentUsd)}
          </span>
          <span className="text-sm text-muted-foreground">
            / {formatUsd(provider.limitUsd)}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-muted">
          <div
            className={`h-full rounded-full ${barColor} transition-all`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Utilization: {formatPercentage(utilization)}</span>
          <span>{provider.recordCount} calls</span>
        </div>
        {provider.topJobName ? (
          <div className="rounded bg-muted/60 px-2 py-1.5 text-xs text-muted-foreground">
            Top consumer: <span className="font-medium">{provider.topJobName}</span>{' '}
            ({formatCurrencyPrecise(provider.topJobCostUsd)})
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

const DAY_OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '14', label: 'Last 14 days' },
  { value: '30', label: 'Last 30 days' },
];

export function BudgetPage(): JSX.Element {
  const [days, setDays] = useState('7');
  const parsedDays = Number(days);

  const summaryQuery = useBudgetSummaryQuery();
  const timeseriesQuery = useBudgetTimeseriesQuery(parsedDays);
  const recordsQuery = useBudgetRecordsQuery({ limit: 25 });

  const providers = useMemo(
    () => summaryQuery.data?.providers ?? [],
    [summaryQuery.data],
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">AI budget</p>
        <p className="text-sm text-muted-foreground">
          Daily provider spend tracked from Nest jobs. Auto-refreshes every
          minute.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {summaryQuery.isLoading
          ? Array.from({ length: 2 }, (_, index) => (
              <Card key={index} className="border bg-background">
                <CardContent className="space-y-3 py-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-8 w-32" />
                  <Skeleton className="h-1.5 w-full" />
                </CardContent>
              </Card>
            ))
          : null}
        {!summaryQuery.isLoading &&
          providers.map((provider) => (
            <ProviderCard key={provider.provider} provider={provider} />
          ))}
        {!summaryQuery.isLoading && providers.length > 0 ? (
          <Card className="border bg-background">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total today</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-semibold">
                  {formatUsd(summaryQuery.data?.totalSpentUsd)}
                </span>
                <span className="text-sm text-muted-foreground">
                  / {formatUsd(summaryQuery.data?.totalLimitUsd)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {summaryQuery.data?.date}
              </p>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <Card className="border bg-background">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-sm font-medium">
            Spending over time
          </CardTitle>
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DAY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {timeseriesQuery.isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : timeseriesQuery.data ? (
            <BudgetTimeseriesChart data={timeseriesQuery.data} />
          ) : (
            <p className="text-sm text-muted-foreground">No data.</p>
          )}
        </CardContent>
      </Card>

      <Card className="border bg-background">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Recent operations</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {recordsQuery.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-6 w-full" />
              ))}
            </div>
          ) : (recordsQuery.data ?? []).length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No operations recorded yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Job</TableHead>
                  <TableHead>Operation</TableHead>
                  <TableHead className="text-right">Tokens</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(recordsQuery.data ?? []).map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(record.createdAt)}
                    </TableCell>
                    <TableCell className="capitalize">{record.provider}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {record.model ?? '—'}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {record.jobName ?? '—'}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {record.operation ?? '—'}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {(record.tokensInput ?? 0) + (record.tokensOutput ?? 0)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrencyPrecise(record.costUsd)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
