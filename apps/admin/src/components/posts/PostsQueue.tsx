import { useEffect, useState, type ReactNode } from 'react';
import { InboxIcon } from 'lucide-react';
import { usePostsQuery } from '@/hooks/usePosts';
import { PostStatus } from '@/types/post.types';
import type { PostSourceName, PostsQueryFilters } from '@/types/post.types';
import { Card, CardContent } from '@/components/ui/card';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PostCard } from './PostCard';

type QueueTab = 'all' | 'top' | 'groups';
type SortOption = 'newest' | 'highest-score';
type SourceFilter = 'all' | PostSourceName;

interface PostsQueueProps {
  title: string;
  description: string;
  status?: PostStatus;
  headerActions?: ReactNode;
}

function LoadingCards() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className="border bg-background">
          <CardContent className="space-y-4 py-4">
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-[92%]" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function buildPagination(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, 'ellipsis', totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
}

function getEmptySubtitle(tab: QueueTab, source: SourceFilter, status?: PostStatus): string {
  if (tab === 'groups') {
    return 'No posts currently match the group-sharing filter.';
  }

  if (tab === 'top') {
    return 'No top-rated posts are waiting in this view.';
  }

  if (source !== 'all') {
    return `No ${source} posts match the current filters.`;
  }

  if (status === PostStatus.APPROVED) {
    return 'Approved posts will appear here after moderation.';
  }

  if (status === PostStatus.REJECTED) {
    return 'Rejected posts will appear here after review.';
  }

  return 'New items will appear here once the collectors and scorers finish.';
}

export function PostsQueue({
  title,
  description,
  status,
  headerActions,
}: PostsQueueProps) {
  const [tab, setTab] = useState<QueueTab>('all');
  const [source, setSource] = useState<SourceFilter>('all');
  const [sort, setSort] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [source, sort, status, tab]);

  const filters: PostsQueryFilters = {
    status,
    sourceName: source === 'all' ? undefined : source,
    recommendation: tab === 'top' ? 'top' : undefined,
    suggestedForGroups: tab === 'groups' ? true : undefined,
    orderBy: sort === 'highest-score' ? 'scorerScore' : 'createdAt',
    order: 'DESC',
    page,
    limit: 20,
  };

  const postsQuery = usePostsQuery(filters);
  const posts = postsQuery.data?.data ?? [];
  const meta = postsQuery.data?.meta;

  const hasPosts = posts.length > 0;
  const totalPages = meta?.totalPages ?? 1;
  const paginationItems = buildPagination(page, totalPages);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {headerActions ? <div className="shrink-0">{headerActions}</div> : null}
      </div>

      <Card className="border bg-background">
        <CardContent className="py-3">
          <div className="flex items-center gap-3">
            <Tabs value={tab} onValueChange={(value) => setTab(value as QueueTab)}>
              <TabsList className="bg-muted p-1">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="top">Top rated</TabsTrigger>
                <TabsTrigger value="groups">For groups</TabsTrigger>
              </TabsList>
            </Tabs>

            <Separator orientation="vertical" className="h-6" />

            <Select
              value={source}
              onValueChange={(value) => setSource(value as SourceFilter)}
            >
              <SelectTrigger className="w-36 bg-background">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                <SelectItem value="arxiv">arXiv</SelectItem>
                <SelectItem value="devto">Dev.to</SelectItem>
                <SelectItem value="nasa_apod">NASA APOD</SelectItem>
                <SelectItem value="reddit">Reddit</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={sort}
              onValueChange={(value) => setSort(value as SortOption)}
            >
              <SelectTrigger className="w-40 bg-background">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="highest-score">Highest score</SelectItem>
              </SelectContent>
            </Select>

            <div className="ml-auto text-sm text-muted-foreground">
              {meta?.total ?? 0} posts
            </div>
          </div>
        </CardContent>
      </Card>

      {postsQuery.isLoading ? <LoadingCards /> : null}

      {!postsQuery.isLoading && !hasPosts ? (
        <Card className="border border-dashed bg-background">
          <CardContent className="py-16 text-center">
            <InboxIcon className="mx-auto mb-4 size-12 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No posts to review</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {getEmptySubtitle(tab, source, status)}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {hasPosts ? (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : null}

      {postsQuery.isError ? (
        <Card className="border border-red-200 bg-red-50">
          <CardContent className="py-4 text-sm text-red-800">
            Failed to load posts. Refresh the page and try again.
          </CardContent>
        </Card>
      ) : null}

      {meta && totalPages > 1 ? (
        <div className="mt-6 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  text="Previous"
                  onClick={(event) => {
                    event.preventDefault();
                    setPage((currentPage) => Math.max(1, currentPage - 1));
                  }}
                  className={meta.page <= 1 ? 'pointer-events-none opacity-50' : undefined}
                />
              </PaginationItem>

              {paginationItems.map((item, index) => (
                <PaginationItem key={`${item}-${index}`}>
                  {item === 'ellipsis' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      href="#"
                      isActive={item === meta.page}
                      onClick={(event) => {
                        event.preventDefault();
                        setPage(item);
                      }}
                    >
                      {item}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  text="Next"
                  onClick={(event) => {
                    event.preventDefault();
                    setPage((currentPage) => Math.min(totalPages, currentPage + 1));
                  }}
                  className={
                    meta.page >= totalPages ? 'pointer-events-none opacity-50' : undefined
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      ) : null}
    </div>
  );
}
