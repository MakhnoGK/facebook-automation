import { api } from '@/lib/api';

export type TopicSuggestionSource = {
  url: string;
  title: string;
  publishedAt?: string;
};

export type TopicSuggestionStatus =
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'generated';

export type TopicSuggestion = {
  id: string;
  categoryId: string;
  category: {
    id: string;
    slug: string;
    nameUk: string;
  };
  titleUk: string;
  summaryUk: string;
  sources: TopicSuggestionSource[];
  aiReasoning: string | null;
  status: TopicSuggestionStatus;
  rejectionReason: string | null;
  rejectedBy: string | null;
  rejectedAt: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  generatedPostId: number | null;
  lastGenerationError: string | null;
  generationAttemptCount: number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
};

export type TopicSuggestionsListFilters = {
  status?: TopicSuggestionStatus[];
  categoryId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'createdAt' | 'expiresAt';
  sortOrder?: 'asc' | 'desc';
};

export type PagedResult<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export type BulkRejectResult = {
  rejectedCount: number;
  skipped: Array<{
    id: string;
    reason: string;
  }>;
};

function buildListParams(
  filters: TopicSuggestionsListFilters,
): Record<string, string | number> {
  return {
    ...(filters.status && filters.status.length > 0
      ? { status: filters.status.join(',') }
      : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.page ? { page: filters.page } : {}),
    ...(filters.pageSize ? { pageSize: filters.pageSize } : {}),
    ...(filters.sortBy ? { sortBy: filters.sortBy } : {}),
    ...(filters.sortOrder ? { sortOrder: filters.sortOrder } : {}),
  };
}

async function list(
  filters: TopicSuggestionsListFilters,
): Promise<PagedResult<TopicSuggestion>> {
  const response = await api.get<PagedResult<TopicSuggestion>>(
    '/api/topic-suggestions',
    {
      params: buildListParams(filters),
    },
  );

  return response.data;
}

async function getOne(id: string): Promise<TopicSuggestion> {
  const response = await api.get<TopicSuggestion>(`/api/topic-suggestions/${id}`);

  return response.data;
}

async function approve(id: string): Promise<TopicSuggestion> {
  const response = await api.post<TopicSuggestion>(
    `/api/topic-suggestions/${id}/approve`,
    {},
  );

  return response.data;
}

async function reject(
  id: string,
  reason?: string,
): Promise<TopicSuggestion> {
  const response = await api.post<TopicSuggestion>(
    `/api/topic-suggestions/${id}/reject`,
    {
      ...(reason ? { reason } : {}),
    },
  );

  return response.data;
}

async function bulkReject(
  ids: string[],
  reason?: string,
): Promise<BulkRejectResult> {
  const response = await api.post<BulkRejectResult>(
    '/api/topic-suggestions/bulk-reject',
    {
      ids,
      ...(reason ? { reason } : {}),
    },
  );

  return response.data;
}

async function retryGeneration(id: string): Promise<TopicSuggestion> {
  const response = await api.post<TopicSuggestion>(
    `/api/topic-suggestions/${id}/retry-generation`,
    {},
  );

  return response.data;
}

export const topicSuggestionsApi = {
  list,
  getOne,
  approve,
  reject,
  bulkReject,
  retryGeneration,
};
