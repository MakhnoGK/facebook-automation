import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  UseMutationResult,
  UseQueryResult,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import type {
  ListFilters,
  TopicCategory,
  CreateTopicCategoryPayload,
  UpdateTopicCategoryPayload,
} from '@/api/topic-categories';
import { topicCategoriesApi } from '@/api/topic-categories';
import { getApiErrorMessage } from '@/lib/api';

type MutationContext = {
  listSnapshots: Array<readonly [readonly unknown[], TopicCategory[] | undefined]>;
  detailSnapshot: TopicCategory | undefined;
};

function getTopicCategoryErrorMessage(error: unknown): string {
  const message = getApiErrorMessage(error);

  if (message === 'Something went wrong while talking to the API.') {
    return 'Сталася помилка';
  }

  return message;
}

function matchesFilters(category: TopicCategory, filters: ListFilters): boolean {
  if (!filters.includeDeleted && category.deletedAt !== null) {
    return false;
  }

  if (filters.enabled !== undefined && category.enabled !== filters.enabled) {
    return false;
  }

  return true;
}

function isTopicCategoriesListKey(
  queryKey: readonly unknown[],
): queryKey is ReturnType<typeof topicCategoryKeys.list> {
  return (
    queryKey[0] === 'topicCategories' &&
    queryKey[1] === 'list' &&
    typeof queryKey[2] === 'object' &&
    queryKey[2] !== null
  );
}

function updateTopicCategoriesListCache(
  current: TopicCategory[] | undefined,
  filters: ListFilters,
  nextCategory: TopicCategory,
): TopicCategory[] | undefined {
  if (!current) {
    return current;
  }

  const exists = current.some((category) => category.id === nextCategory.id);

  if (!exists) {
    return current;
  }

  return current
    .map((category) => (category.id === nextCategory.id ? nextCategory : category))
    .filter((category) => matchesFilters(category, filters));
}

export const topicCategoryKeys = {
  all: ['topicCategories'] as const,
  lists: ['topicCategories', 'list'] as const,
  list: (filters: ListFilters) => ['topicCategories', 'list', filters] as const,
  detail: (id: string) => ['topicCategories', 'detail', id] as const,
};

export function useTopicCategoriesList(
  filters: ListFilters,
): UseQueryResult<TopicCategory[]> {
  return useQuery({
    queryKey: topicCategoryKeys.list(filters),
    queryFn: () => topicCategoriesApi.list(filters),
    placeholderData: (previousData) => previousData,
  });
}

export function useTopicCategory(
  id: string | null,
): UseQueryResult<TopicCategory> {
  return useQuery({
    queryKey: id === null ? ['topicCategories', 'detail', 'empty'] : topicCategoryKeys.detail(id),
    queryFn: async () => {
      if (id === null) {
        throw new Error('Topic category id is required');
      }

      return topicCategoriesApi.getOne(id);
    },
    enabled: id !== null,
  });
}

export function useCreateTopicCategory(): UseMutationResult<
  TopicCategory,
  unknown,
  CreateTopicCategoryPayload
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTopicCategoryPayload) =>
      topicCategoriesApi.create(payload),
    onError: (error) => {
      toast.error(getTopicCategoryErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Категорію створено');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: topicCategoryKeys.all });
    },
  });
}

export function useUpdateTopicCategory(): UseMutationResult<
  TopicCategory,
  unknown,
  {
    id: string;
    payload: UpdateTopicCategoryPayload;
    currentCategory?: TopicCategory;
  },
  MutationContext
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateTopicCategoryPayload;
      currentCategory?: TopicCategory;
    }) => topicCategoriesApi.update(id, payload),
    onMutate: async ({ id, payload, currentCategory }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: topicCategoryKeys.lists }),
        queryClient.cancelQueries({ queryKey: topicCategoryKeys.detail(id) }),
      ]);

      const listSnapshots = queryClient.getQueriesData<TopicCategory[]>({
        queryKey: topicCategoryKeys.lists,
      });
      const detailSnapshot = queryClient.getQueryData<TopicCategory>(
        topicCategoryKeys.detail(id),
      );
      const baseCategory = detailSnapshot ?? currentCategory;

      if (baseCategory) {
        const optimisticCategory: TopicCategory = {
          ...baseCategory,
          ...payload,
        };

        for (const [queryKey] of listSnapshots) {
          if (!isTopicCategoriesListKey(queryKey)) {
            continue;
          }

          queryClient.setQueryData<TopicCategory[]>(queryKey, (current) =>
            updateTopicCategoriesListCache(current, queryKey[2], optimisticCategory),
          );
        }

        queryClient.setQueryData(topicCategoryKeys.detail(id), optimisticCategory);
      }

      return {
        listSnapshots,
        detailSnapshot,
      } satisfies MutationContext;
    },
    onError: (error, variables, context) => {
      if (context) {
        for (const [queryKey, data] of context.listSnapshots) {
          queryClient.setQueryData(queryKey, data);
        }

        queryClient.setQueryData(
          topicCategoryKeys.detail(variables.id),
          context.detailSnapshot,
        );
      }

      toast.error(getTopicCategoryErrorMessage(error));
    },
    onSuccess: (category) => {
      const listSnapshots = queryClient.getQueriesData<TopicCategory[]>({
        queryKey: topicCategoryKeys.lists,
      });

      for (const [queryKey] of listSnapshots) {
        if (!isTopicCategoriesListKey(queryKey)) {
          continue;
        }

        queryClient.setQueryData<TopicCategory[]>(queryKey, (current) =>
          updateTopicCategoriesListCache(current, queryKey[2], category),
        );
      }

      queryClient.setQueryData(topicCategoryKeys.detail(category.id), category);
      toast.success('Категорію оновлено');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: topicCategoryKeys.all });
    },
  });
}

export function useSoftDeleteTopicCategory(): UseMutationResult<
  void,
  unknown,
  string
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => topicCategoriesApi.softDelete(id),
    onError: (error) => {
      toast.error(getTopicCategoryErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Категорію видалено');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: topicCategoryKeys.all });
    },
  });
}

export function useRestoreTopicCategory(): UseMutationResult<
  TopicCategory,
  unknown,
  string
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => topicCategoriesApi.restore(id),
    onError: (error) => {
      toast.error(getTopicCategoryErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Категорію відновлено');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: topicCategoryKeys.all });
    },
  });
}
