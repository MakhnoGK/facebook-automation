import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { StatsBar } from '@/components/posts/StatsBar';
import { usePostStatsQuery } from '@/hooks/usePosts';
import { cn } from '@/lib/utils';

const PAGE_TITLES: Record<string, string> = {
  '/queue': 'Queue',
  '/approved': 'Approved',
  '/rejected': 'Rejected',
  '/incidents': 'Incidents',
  '/topics/queue': 'Черга тем',
  '/topics/categories': 'Огляд тем',
};

export function AppLayout(): JSX.Element {
  const location = useLocation();
  const pageTitle =
    PAGE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/topics') ? 'Огляд тем' : 'Moderation');
  const { data: stats, isLoading } = usePostStatsQuery();
  const mainContentWidth = location.pathname.startsWith('/topics')
    ? 'max-w-7xl'
    : 'max-w-4xl';

  return (
    <div className="h-screen bg-muted/20">
      <div className="flex h-full">
        <aside className="w-60 shrink-0 border-r bg-background">
          <Sidebar />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
            <div className="flex h-14 items-center justify-between px-6">
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold text-foreground">
                  {pageTitle}
                </h1>
              </div>
              <StatsBar stats={stats} isLoading={isLoading} />
            </div>
          </header>

          <main className="flex-1">
            <div className={cn('mx-auto px-6 py-6', mainContentWidth)}>
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
