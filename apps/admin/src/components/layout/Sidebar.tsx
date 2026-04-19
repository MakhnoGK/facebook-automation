import {
  BookOpenTextIcon,
  CheckCircle2Icon,
  InboxIcon,
  ShieldAlertIcon,
  TagsIcon,
  TimerResetIcon,
  XCircleIcon,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useDailyApiCostsQuery } from '@/hooks/useApiUsage';
import { usePostStatsQuery } from '@/hooks/usePosts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface SidebarProps {
  className?: string;
}

interface SidebarNavItem {
  label: string;
  to: string;
  icon: typeof InboxIcon;
  badge?: number;
}

function formatUsd(amount: number | undefined): string {
  if (amount === undefined) {
    return '--';
  }

  return `$${amount.toFixed(2)}`;
}

export function Sidebar({ className }: SidebarProps): JSX.Element {
  const location = useLocation();
  const { data: stats } = usePostStatsQuery();
  const { data: apiCosts } = useDailyApiCostsQuery();
  const isTopicReviewActive = location.pathname.startsWith('/topics');

  const navItems: SidebarNavItem[] = [
    {
      label: 'Queue',
      to: '/queue',
      icon: InboxIcon,
      badge: stats?.pendingReview,
    },
    {
      label: 'Approved',
      to: '/approved',
      icon: CheckCircle2Icon,
      badge: stats?.approved,
    },
    {
      label: 'Rejected',
      to: '/rejected',
      icon: XCircleIcon,
      badge: stats?.rejected,
    },
    {
      label: 'Incidents',
      to: '/incidents',
      icon: ShieldAlertIcon,
    },
  ];

  return (
    <div className={cn('flex h-full w-full flex-col bg-background', className)}>
      <div className="p-6">
        <p className="text-sm font-semibold text-foreground">Науковий Фронт</p>
        <p className="mt-1 text-xs text-muted-foreground">Admin</p>
        <Separator className="mt-4" />
      </div>

      <nav className="flex flex-col gap-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
            >
              {({ isActive }) => (
                <Button
                  variant="ghost"
                  className={cn(
                    'h-9 w-full justify-start px-3 text-sm text-foreground transition-colors duration-150',
                    isActive && 'bg-muted font-medium',
                  )}
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <Badge
                      variant="secondary"
                      className="ml-auto min-w-5 justify-center px-1.5"
                    >
                      {item.badge}
                    </Badge>
                  ) : null}
                </Button>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="px-3 pt-4">
        <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Огляд тем
        </p>
        <div className="flex flex-col gap-1">
          <NavLink to="/topics">
            {() => (
              <Button
                variant="ghost"
                className={cn(
                  'h-9 w-full justify-start px-3 text-sm text-foreground transition-colors duration-150',
                  isTopicReviewActive && 'bg-muted font-medium',
                )}
              >
                <BookOpenTextIcon className="size-4" />
                <span>Огляд тем</span>
              </Button>
            )}
          </NavLink>

          <NavLink to="/topics/queue">
            {({ isActive }) => (
              <Button
                variant="ghost"
                className={cn(
                  'h-8 w-full justify-start px-3 pl-9 text-sm text-muted-foreground transition-colors duration-150',
                  isActive && 'bg-muted text-foreground',
                )}
              >
                <TimerResetIcon className="size-4" />
                <span>Черга тем</span>
              </Button>
            )}
          </NavLink>

          <NavLink to="/topics/categories">
            {({ isActive }) => (
              <Button
                variant="ghost"
                className={cn(
                  'h-8 w-full justify-start px-3 pl-9 text-sm text-muted-foreground transition-colors duration-150',
                  isActive && 'bg-muted text-foreground',
                )}
              >
                <TagsIcon className="size-4" />
                <span>Категорії</span>
              </Button>
            )}
          </NavLink>
        </div>
      </div>

      <div className="mt-auto p-6">
        <Separator className="mb-4" />
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Today
          </p>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">Published</span>
            <span className="font-medium">{stats?.published ?? '--'} posts</span>
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">API cost</span>
            <span className="font-medium">{formatUsd(apiCosts?.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
