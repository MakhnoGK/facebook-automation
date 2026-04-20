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
  '/jobs': 'Jobs',
  '/budget': 'Budget',
  '/settings/notifications': 'Notifications',
  '/topics/queue': 'Черга тем',
  '/topics/categories': 'Огляд тем',
};

function resolvePageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) {
    return PAGE_TITLES[pathname];
  }
  if (pathname.startsWith('/topics')) {
    return 'Огляд тем';
  }
  if (pathname.startsWith('/jobs')) {
    return 'Jobs';
  }
  if (pathname.startsWith('/settings')) {
    return 'Settings';
  }
  return 'Moderation';
}

export function AppLayout(): JSX.Element {
  const location = useLocation();
  const pageTitle = resolvePageTitle(location.pathname);
  const { data: stats, isLoading } = usePostStatsQuery();
  const isWideLayout =
    location.pathname.startsWith('/topics') ||
    location.pathname.startsWith('/jobs') ||
    location.pathname.startsWith('/budget') ||
    location.pathname.startsWith('/settings');
  const mainContentWidth = isWideLayout ? 'max-w-7xl' : 'max-w-4xl';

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
