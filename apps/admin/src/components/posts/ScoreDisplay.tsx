import type { ScorerDimensions } from '@/types/post.types';
import { cn } from '@/lib/utils';

const SCORE_WIDTH_CLASS: Record<number, string> = {
  0: 'w-[0%]',
  1: 'w-[10%]',
  2: 'w-[20%]',
  3: 'w-[30%]',
  4: 'w-[40%]',
  5: 'w-[50%]',
  6: 'w-[60%]',
  7: 'w-[70%]',
  8: 'w-[80%]',
  9: 'w-[90%]',
  10: 'w-[100%]',
};

interface ScoreDisplayProps {
  dimensions: ScorerDimensions | null;
}

interface ScoreDimensionRow {
  key: string;
  label: string;
  value: number;
}

function formatLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char: string) => char.toUpperCase());
}

function getWidthClass(value: number): string {
  const bucket = Math.max(0, Math.min(10, Math.round(value)));

  return SCORE_WIDTH_CLASS[bucket];
}

function getBarClass(value: number): string {
  if (value >= 7) {
    return 'bg-primary';
  }

  if (value >= 5) {
    return 'bg-foreground/50';
  }

  return 'bg-muted-foreground/35';
}

export function ScoreDisplay({ dimensions }: ScoreDisplayProps) {
  if (!dimensions) {
    return null;
  }

  const preferredRows: ScoreDimensionRow[] = [
    { key: 'hook', label: 'Hook', value: dimensions.hook },
    { key: 'clarity', label: 'Clarity', value: dimensions.clarity },
    {
      key: 'engagement_potential',
      label: 'Engagement',
      value: dimensions.engagement_potential,
    },
    {
      key: 'topic_relevance',
      label: 'Relevance',
      value: dimensions.topic_relevance,
    },
    {
      key: 'share_worthiness',
      label: 'Shareability',
      value: dimensions.share_worthiness,
    },
  ].filter((row) => Number.isFinite(row.value));

  const rows =
    preferredRows.length > 0
      ? preferredRows
      : Object.entries(dimensions)
          .filter((entry): entry is [string, number] => Number.isFinite(entry[1]))
          .slice(0, 5)
          .map(([key, value]) => ({
            key,
            label: formatLabel(key),
            value,
          }));

  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-[16ch_1fr_3ch] items-center gap-3">
          <span className="text-xs text-muted-foreground">{row.label}</span>
          <div className="h-1.5 rounded-full bg-muted">
            <div
              className={cn(
                'h-1.5 rounded-full transition-all',
                getWidthClass(row.value),
                getBarClass(row.value),
              )}
            />
          </div>
          <span className="text-right text-xs font-medium text-foreground">
            {Math.round(row.value)}
          </span>
        </div>
      ))}
    </div>
  );
}
