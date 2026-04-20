import { useMemo } from 'react';
import type { BudgetTimeseries } from '@/types/budget.types';

interface BudgetTimeseriesChartProps {
  data: BudgetTimeseries;
}

interface DayBucket {
  date: string;
  byProvider: Record<string, number>;
  total: number;
}

const PROVIDER_COLOR: Record<string, string> = {
  anthropic: '#6366f1',
  openai: '#10b981',
};

const DEFAULT_COLORS = ['#f59e0b', '#8b5cf6', '#ef4444', '#0ea5e9'];

function colorForProvider(provider: string, index: number): string {
  return PROVIDER_COLOR[provider] ?? DEFAULT_COLORS[index % DEFAULT_COLORS.length];
}

export function BudgetTimeseriesChart({
  data,
}: BudgetTimeseriesChartProps): JSX.Element {
  const { buckets, providers, maxTotal } = useMemo(() => {
    const bucketMap = new Map<string, DayBucket>();
    const providerSet = new Set<string>();

    for (const point of data.points) {
      providerSet.add(point.provider);
      const existing = bucketMap.get(point.date) ?? {
        date: point.date,
        byProvider: {},
        total: 0,
      };
      existing.byProvider[point.provider] =
        (existing.byProvider[point.provider] ?? 0) + point.costUsd;
      existing.total += point.costUsd;
      bucketMap.set(point.date, existing);
    }

    const sortedBuckets = Array.from(bucketMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    const sortedProviders = Array.from(providerSet).sort();
    const max = sortedBuckets.reduce(
      (acc, bucket) => Math.max(acc, bucket.total),
      0,
    );

    return {
      buckets: sortedBuckets,
      providers: sortedProviders,
      maxTotal: max > 0 ? max : 1,
    };
  }, [data]);

  if (buckets.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
        No spending data in selected window.
      </div>
    );
  }

  const barWidth = 100 / buckets.length;

  return (
    <div className="space-y-3">
      <div className="relative h-48 w-full">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          {buckets.map((bucket, index) => {
            let offsetFromBottom = 0;
            const segments = providers
              .map((provider, providerIndex) => {
                const value = bucket.byProvider[provider] ?? 0;
                if (value <= 0) {
                  return null;
                }
                const heightPct = (value / maxTotal) * 100;
                const y = 100 - offsetFromBottom - heightPct;
                offsetFromBottom += heightPct;
                return (
                  <rect
                    key={`${bucket.date}-${provider}`}
                    x={barWidth * index + barWidth * 0.15}
                    y={y}
                    width={barWidth * 0.7}
                    height={heightPct}
                    fill={colorForProvider(provider, providerIndex)}
                  />
                );
              })
              .filter(Boolean);

            return (
              <g key={bucket.date}>
                {segments}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap gap-3">
          {providers.map((provider, index) => (
            <div key={provider} className="flex items-center gap-1.5">
              <span
                className="inline-block size-2.5 rounded-sm"
                style={{ backgroundColor: colorForProvider(provider, index) }}
              />
              <span>{provider}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          {buckets.map((bucket) => (
            <span key={bucket.date}>{bucket.date.slice(5)}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
