import { api } from '@/lib/api';

export type TopicCategory = {
  id: string;
  slug: string;
  nameUk: string;
  description: string | null;
  promptHints: string | null;
  enabled: boolean;
  suggestionsPerRun: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type CreateTopicCategoryPayload = {
  slug: string;
  nameUk: string;
  description?: string | null;
  promptHints?: string | null;
  enabled?: boolean;
  suggestionsPerRun?: number;
};

export type UpdateTopicCategoryPayload = {
  nameUk?: string;
  description?: string | null;
  promptHints?: string | null;
  enabled?: boolean;
  suggestionsPerRun?: number;
};

export type ListFilters = {
  enabled?: boolean;
  includeDeleted?: boolean;
};

async function list(filters?: ListFilters): Promise<TopicCategory[]> {
  const response = await api.get<TopicCategory[]>('/api/topic-categories', {
    params: filters,
  });

  return response.data;
}

async function getOne(id: string): Promise<TopicCategory> {
  const response = await api.get<TopicCategory>(`/api/topic-categories/${id}`);

  return response.data;
}

async function create(
  payload: CreateTopicCategoryPayload,
): Promise<TopicCategory> {
  const response = await api.post<TopicCategory>('/api/topic-categories', payload);

  return response.data;
}

async function update(
  id: string,
  payload: UpdateTopicCategoryPayload,
): Promise<TopicCategory> {
  const response = await api.patch<TopicCategory>(
    `/api/topic-categories/${id}`,
    payload,
  );

  return response.data;
}

async function softDelete(id: string): Promise<void> {
  await api.delete(`/api/topic-categories/${id}`);
}

async function restore(id: string): Promise<TopicCategory> {
  const response = await api.post<TopicCategory>(
    `/api/topic-categories/${id}/restore`,
  );

  return response.data;
}

export const topicCategoriesApi = {
  list,
  getOne,
  create,
  update,
  softDelete,
  restore,
};
