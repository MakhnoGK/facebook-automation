import type { PostStats } from '@/types/post.types';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

interface StatsBarProps {
  stats?: PostStats;
  isLoading: boolean;
}

export function StatsBar({ stats, isLoading }: StatsBarProps) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Pending:</span>
        {isLoading ? (
          <Skeleton className="h-4 w-8" />
        ) : (
          <span className="font-medium">{stats?.pendingReview ?? 0}</span>
        )}
      </div>

      <Separator orientation="vertical" className="h-4" />

      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Approved:</span>
        {isLoading ? (
          <Skeleton className="h-4 w-8" />
        ) : (
          <span className="font-medium">{stats?.approved ?? 0}</span>
        )}
      </div>

      <Separator orientation="vertical" className="h-4" />

      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">Published:</span>
        {isLoading ? (
          <Skeleton className="h-4 w-8" />
        ) : (
          <span className="font-medium">{stats?.published ?? 0}</span>
        )}
      </div>

      {isLoading ? (
        <>
          <Separator orientation="vertical" className="h-4" />
          <Skeleton className="h-4 w-16" />
        </>
      ) : stats && stats.suggestedForGroups > 0 ? (
        <>
          <Separator orientation="vertical" className="h-4" />
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">For groups:</span>
            <span className="font-medium text-purple-600">
              {stats.suggestedForGroups}
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}
