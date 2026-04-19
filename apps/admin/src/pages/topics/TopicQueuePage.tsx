import { useEffect, useMemo, useState } from 'react';
import { InboxIcon, Loader2Icon, RefreshCcwIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { useTopicCategoriesList } from '@/hooks/useTopicCategories';
import {
  useApproveTopicSuggestion,
  useBulkRejectTopicSuggestions,
  useRejectTopicSuggestion,
  useRetryTopicGeneration,
  useTopicSuggestion,
  useTopicSuggestionsList,
} from '@/hooks/useTopicSuggestions';
import { TopicSuggestionCard } from '@/components/topics/TopicSuggestionCard';
import { RejectSuggestionDialog } from '@/components/topics/RejectSuggestionDialog';
import { TopicSuggestionDetailsSheet } from '@/components/topics/TopicSuggestionDetailsSheet';
import type {
  TopicSuggestion,
  TopicSuggestionStatus,
} from '@/api/topic-suggestions';
import {
  mapSortOptionToFilters,
  TOPIC_SUGGESTION_STATUS_OPTIONS,
  type SuggestionSortOption,
} from '@/components/topics/topic-suggestion-utils';

function buildPagination(
  currentPage: number,
  totalPages: number,
): Array<number | 'ellipsis'> {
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

function LoadingCards(): JSX.Element {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} className="border bg-background">
          <CardContent className="flex flex-col gap-4 py-5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-[88%]" />
            </div>
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-[92%]" />
              <Skeleton className="h-4 w-[70%]" />
            </div>
            <Skeleton className="h-9 w-full rounded-lg" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function useDebouncedValue(value: string, delayMs: number): string {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect((): (() => void) => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => window.clearTimeout(timeoutId);
  }, [delayMs, value]);

  return debouncedValue;
}

function useMinuteTicker(): number {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect((): (() => void) => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, []);

  return nowMs;
}

type RejectDialogState =
  | {
      kind: 'single';
      suggestion: TopicSuggestion;
    }
  | {
      kind: 'bulk';
      ids: string[];
    }
  | null;

const DEFAULT_STATUSES: TopicSuggestionStatus[] = ['pending_approval'];
const PAGE_SIZE = 20;

export function TopicQueuePage(): JSX.Element {
  const [selectedStatuses, setSelectedStatuses] =
    useState<TopicSuggestionStatus[]>(DEFAULT_STATUSES);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchValue, setSearchValue] = useState('');
  const [sortOption, setSortOption] = useState<SuggestionSortOption>('newest');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [rejectDialogState, setRejectDialogState] =
    useState<RejectDialogState>(null);
  const [activeSuggestionId, setActiveSuggestionId] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(searchValue, 300);
  const nowMs = useMinuteTicker();
  const categoriesFilters = useMemo(() => ({ enabled: true }), []);
  const categoriesQuery = useTopicCategoriesList(categoriesFilters);
  const sorting = useMemo(() => mapSortOptionToFilters(sortOption), [sortOption]);
  const filters = useMemo(
    () => ({
      ...(selectedStatuses.length > 0 ? { status: selectedStatuses } : {}),
      ...(selectedCategoryId !== 'all' ? { categoryId: selectedCategoryId } : {}),
      ...(debouncedSearch.trim() !== '' ? { search: debouncedSearch.trim() } : {}),
      page,
      pageSize: PAGE_SIZE,
      sortBy: sorting.sortBy,
      sortOrder: sorting.sortOrder,
    }),
    [debouncedSearch, page, selectedCategoryId, selectedStatuses, sorting],
  );
  const suggestionsQuery = useTopicSuggestionsList(filters);
  const detailQuery = useTopicSuggestion(activeSuggestionId);
  const approveMutation = useApproveTopicSuggestion();
  const rejectMutation = useRejectTopicSuggestion();
  const bulkRejectMutation = useBulkRejectTopicSuggestions();
  const retryMutation = useRetryTopicGeneration();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCategoryId, selectedStatuses, sortOption]);

  useEffect(() => {
    setSelectedIds((current) => {
      const pendingIds = new Set(
        (suggestionsQuery.data?.items ?? [])
          .filter((item) => item.status === 'pending_approval')
          .map((item) => item.id),
      );

      return current.filter((id) => pendingIds.has(id));
    });
  }, [suggestionsQuery.data?.items]);

  const suggestions = suggestionsQuery.data?.items ?? [];
  const total = suggestionsQuery.data?.total ?? 0;
  const totalPages = Math.max(
    1,
    Math.ceil(total / (suggestionsQuery.data?.pageSize ?? PAGE_SIZE)),
  );
  const paginationItems = buildPagination(page, totalPages);
  const hasNonDefaultFilters =
    selectedStatuses.length !== DEFAULT_STATUSES.length ||
    selectedStatuses.some((status) => !DEFAULT_STATUSES.includes(status)) ||
    selectedCategoryId !== 'all' ||
    searchValue.trim() !== '' ||
    sortOption !== 'newest';
  const isDefaultPendingOnly =
    selectedStatuses.length === 1 && selectedStatuses[0] === 'pending_approval';
  const activeSuggestion =
    detailQuery.data ??
    suggestions.find((suggestion) => suggestion.id === activeSuggestionId) ??
    null;
  const visibleStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const visibleEnd = total === 0 ? 0 : Math.min(page * PAGE_SIZE, total);

  function toggleStatus(status: TopicSuggestionStatus): void {
    setSelectedStatuses((current) =>
      current.includes(status)
        ? current.filter((item) => item !== status)
        : [...current, status],
    );
  }

  function resetFilters(): void {
    setSelectedStatuses(DEFAULT_STATUSES);
    setSelectedCategoryId('all');
    setSearchValue('');
    setSortOption('newest');
    setPage(1);
  }

  function handleSelectSuggestion(id: string, checked: boolean): void {
    setSelectedIds((current) =>
      checked ? [...current, id] : current.filter((currentId) => currentId !== id),
    );
  }

  async function handleApprove(id: string): Promise<void> {
    await approveMutation.mutateAsync(id);
    setSelectedIds((current) => current.filter((currentId) => currentId !== id));
  }

  async function handleRetry(id: string): Promise<void> {
    await retryMutation.mutateAsync(id);
  }

  async function handleReject(reason?: string): Promise<void> {
    if (!rejectDialogState) {
      return;
    }

    if (rejectDialogState.kind === 'single') {
      await rejectMutation.mutateAsync({
        id: rejectDialogState.suggestion.id,
        reason,
      });
      setSelectedIds((current) =>
        current.filter((id) => id !== rejectDialogState.suggestion.id),
      );
      return;
    }

    await bulkRejectMutation.mutateAsync({
      ids: rejectDialogState.ids,
      reason,
    });
    setSelectedIds([]);
  }

  return (
    <>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold text-foreground">Черга тем</h2>
          <p className="text-sm text-muted-foreground">
            Перегляньте та схваліть теми, запропоновані AI для публікації
          </p>
        </div>

        <Card className="border bg-background">
          <CardContent className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap gap-2">
                {TOPIC_SUGGESTION_STATUS_OPTIONS.map((option) => {
                  const isActive = selectedStatuses.includes(option.value);

                  return (
                    <Button
                      key={option.value}
                      type="button"
                      variant={isActive ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleStatus(option.value)}
                    >
                      {option.label}
                    </Button>
                  );
                })}
              </div>

              {hasNonDefaultFilters ? (
                <Button type="button" variant="link" onClick={resetFilters}>
                  Очистити фільтри
                </Button>
              ) : null}
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[220px_minmax(0,1fr)_220px]">
              <Select
                value={selectedCategoryId}
                onValueChange={(value) => setSelectedCategoryId(value)}
              >
                <SelectTrigger className="w-full bg-background">
                  <SelectValue placeholder="Категорія" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">Усі категорії</SelectItem>
                    {(categoriesQuery.data ?? []).map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.nameUk}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Input
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Пошук за назвою теми"
              />

              <Select
                value={sortOption}
                onValueChange={(value) => setSortOption(value as SuggestionSortOption)}
              >
                <SelectTrigger className="w-full bg-background">
                  <SelectValue placeholder="Сортування" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="newest">Найновіші</SelectItem>
                    <SelectItem value="oldest">Старіші</SelectItem>
                    <SelectItem value="expiring">Скоро спливає</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {selectedIds.length > 0 ? (
          <Card className="border border-red-200 bg-red-50">
            <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm font-medium text-red-900">
                Обрано: {selectedIds.length}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() =>
                    setRejectDialogState({
                      kind: 'bulk',
                      ids: selectedIds,
                    })
                  }
                >
                  Відхилити обрані
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedIds([])}
                >
                  Скасувати вибір
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {suggestionsQuery.isLoading ? <LoadingCards /> : null}

        {!suggestionsQuery.isLoading && suggestionsQuery.isError ? (
          <Alert variant="destructive">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <AlertTitle>Не вдалося завантажити чергу тем</AlertTitle>
                <AlertDescription>
                  Спробуйте оновити список або перевірте доступність API.
                </AlertDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void suggestionsQuery.refetch()}
              >
                <RefreshCcwIcon />
                Повторити
              </Button>
            </div>
          </Alert>
        ) : null}

        {!suggestionsQuery.isLoading &&
        !suggestionsQuery.isError &&
        suggestions.length === 0 ? (
          <Card className="border border-dashed bg-background">
            <CardContent className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-center">
              <div className="rounded-full bg-muted p-4 text-muted-foreground">
                <InboxIcon className="size-6" />
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="text-lg font-semibold text-foreground">
                  {isDefaultPendingOnly
                    ? '🎉 Усе розглянуто! Наступний огляд — завтра о 08:00.'
                    : 'Немає тем за обраними фільтрами'}
                </h3>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {!suggestionsQuery.isLoading &&
        !suggestionsQuery.isError &&
        suggestions.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {suggestions.map((suggestion) => (
              <TopicSuggestionCard
                key={suggestion.id}
                isApproving={
                  approveMutation.isPending && approveMutation.variables === suggestion.id
                }
                isRejecting={
                  rejectMutation.isPending &&
                  rejectMutation.variables?.id === suggestion.id
                }
                isRetrying={
                  retryMutation.isPending && retryMutation.variables === suggestion.id
                }
                isSelected={selectedIds.includes(suggestion.id)}
                nowMs={nowMs}
                suggestion={suggestion}
                onApprove={(id) => void handleApprove(id)}
                onOpenDetails={setActiveSuggestionId}
                onOpenReject={(item) =>
                  setRejectDialogState({
                    kind: 'single',
                    suggestion: item,
                  })
                }
                onRetry={(id) => void handleRetry(id)}
                onSelect={handleSelectSuggestion}
              />
            ))}
          </div>
        ) : null}

        {!suggestionsQuery.isLoading &&
        !suggestionsQuery.isError &&
        total > 0 ? (
          <div className="flex flex-col gap-4 border-t pt-4">
            <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>
                Показано {visibleStart}-{visibleEnd} з {total}
              </span>
              {(approveMutation.isPending ||
                rejectMutation.isPending ||
                bulkRejectMutation.isPending) ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2Icon className="size-4 animate-spin" />
                  Оновлюємо чергу
                </span>
              ) : null}
            </div>

            {totalPages > 1 ? (
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      text="Назад"
                      onClick={(event) => {
                        event.preventDefault();
                        setPage((currentPage) => Math.max(1, currentPage - 1));
                      }}
                      className={page <= 1 ? 'pointer-events-none opacity-50' : undefined}
                    />
                  </PaginationItem>

                  {paginationItems.map((item, index) => (
                    <PaginationItem key={`${item}-${index}`}>
                      {item === 'ellipsis' ? (
                        <PaginationEllipsis />
                      ) : (
                        <PaginationLink
                          href="#"
                          isActive={item === page}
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
                      text="Далі"
                      onClick={(event) => {
                        event.preventDefault();
                        setPage((currentPage) => Math.min(totalPages, currentPage + 1));
                      }}
                      className={
                        page >= totalPages ? 'pointer-events-none opacity-50' : undefined
                      }
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            ) : null}
          </div>
        ) : null}
      </div>

      <RejectSuggestionDialog
        count={
          rejectDialogState?.kind === 'bulk'
            ? rejectDialogState.ids.length
            : rejectDialogState?.kind === 'single'
              ? 1
              : 0
        }
        isPending={rejectMutation.isPending || bulkRejectMutation.isPending}
        open={rejectDialogState !== null}
        suggestionTitle={
          rejectDialogState?.kind === 'single'
            ? rejectDialogState.suggestion.titleUk
            : undefined
        }
        onOpenChange={(open) => {
          if (!open) {
            setRejectDialogState(null);
          }
        }}
        onSubmit={handleReject}
      />

      <TopicSuggestionDetailsSheet
        isApproving={
          approveMutation.isPending && approveMutation.variables === activeSuggestion?.id
        }
        isRejecting={
          rejectMutation.isPending &&
          rejectMutation.variables?.id === activeSuggestion?.id
        }
        isRetrying={
          retryMutation.isPending && retryMutation.variables === activeSuggestion?.id
        }
        open={activeSuggestionId !== null}
        suggestion={activeSuggestion}
        onApprove={(id) => void handleApprove(id)}
        onOpenReject={(suggestion) =>
          setRejectDialogState({
            kind: 'single',
            suggestion,
          })
        }
        onRetry={(id) => void handleRetry(id)}
        onOpenChange={(open) => {
          if (!open) {
            setActiveSuggestionId(null);
          }
        }}
      />
    </>
  );
}
