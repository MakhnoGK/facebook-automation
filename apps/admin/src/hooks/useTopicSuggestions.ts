import {
  keepPreviousData,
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
  BulkRejectResult,
  TopicSuggestion,
  TopicSuggestionsListFilters,
} from '@/api/topic-suggestions';
import { topicSuggestionsApi } from '@/api/topic-suggestions';
import { getApiErrorMessage } from '@/lib/api';

function getTopicSuggestionsErrorMessage(error: unknown): string {
  const message = getApiErrorMessage(error);

  if (message === 'Something went wrong while talking to the API.') {
    return 'Сталася помилка';
  }

  return message;
}

export const topicSuggestionKeys = {
  all: ['topicSuggestions'] as const,
  list: (filters: TopicSuggestionsListFilters) =>
    ['topicSuggestions', 'list', filters] as const,
  detail: (id: string) => ['topicSuggestions', id] as const,
};

export function useTopicSuggestionsList(
  filters: TopicSuggestionsListFilters,
): UseQueryResult<{
  items: TopicSuggestion[];
  total: number;
  page: number;
  pageSize: number;
}> {
  return useQuery({
    queryKey: topicSuggestionKeys.list(filters),
    queryFn: () => topicSuggestionsApi.list(filters),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}

export function useTopicSuggestion(
  id: string | null,
): UseQueryResult<TopicSuggestion> {
  return useQuery({
    queryKey: id === null ? ['topicSuggestions', 'empty'] : topicSuggestionKeys.detail(id),
    queryFn: async () => {
      if (id === null) {
        throw new Error('Topic suggestion id is required');
      }

      return topicSuggestionsApi.getOne(id);
    },
    enabled: id !== null,
  });
}

export function useApproveTopicSuggestion(): UseMutationResult<
  TopicSuggestion,
  unknown,
  string
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => topicSuggestionsApi.approve(id),
    onError: (error) => {
      toast.error(getTopicSuggestionsErrorMessage(error));
    },
    onSuccess: async (suggestion) => {
      toast.success('Тему схвалено, розпочато генерацію контенту');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: topicSuggestionKeys.all }),
        queryClient.invalidateQueries({
          queryKey: topicSuggestionKeys.detail(suggestion.id),
        }),
      ]);
    },
  });
}

export function useRetryTopicGeneration(): UseMutationResult<
  TopicSuggestion,
  unknown,
  string
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => topicSuggestionsApi.retryGeneration(id),
    onError: (error) => {
      toast.error(getTopicSuggestionsErrorMessage(error));
    },
    onSuccess: async (suggestion) => {
      toast.success('Генерацію перезапущено');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: topicSuggestionKeys.all }),
        queryClient.invalidateQueries({
          queryKey: topicSuggestionKeys.detail(suggestion.id),
        }),
      ]);
    },
  });
}

export function useRejectTopicSuggestion(): UseMutationResult<
  TopicSuggestion,
  unknown,
  {
    id: string;
    reason?: string;
  }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      topicSuggestionsApi.reject(id, reason),
    onError: (error) => {
      toast.error(getTopicSuggestionsErrorMessage(error));
    },
    onSuccess: async (suggestion) => {
      toast.success('Тему відхилено');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: topicSuggestionKeys.all }),
        queryClient.invalidateQueries({
          queryKey: topicSuggestionKeys.detail(suggestion.id),
        }),
      ]);
    },
  });
}

export function useBulkRejectTopicSuggestions(): UseMutationResult<
  BulkRejectResult,
  unknown,
  {
    ids: string[];
    reason?: string;
  }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ids, reason }: { ids: string[]; reason?: string }) =>
      topicSuggestionsApi.bulkReject(ids, reason),
    onError: (error) => {
      toast.error(getTopicSuggestionsErrorMessage(error));
    },
    onSuccess: async (result) => {
      toast.success(`Відхилено ${result.rejectedCount} тем`);
      await queryClient.invalidateQueries({ queryKey: topicSuggestionKeys.all });
    },
  });
}
