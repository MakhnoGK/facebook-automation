import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { PaginatedResponse, Post, PostStats, PostsQueryFilters } from '@/types/post.types';

export const postsKeys = {
  all: ['posts'] as const,
  list: (filters: PostsQueryFilters) => ['posts', filters] as const,
  detail: (id: number) => ['posts', 'detail', id] as const,
  stats: ['posts', 'stats'] as const,
};

export function usePostsQuery(filters: PostsQueryFilters) {
  return useQuery({
    queryKey: postsKeys.list(filters),
    queryFn: async () => {
      const response = await api.get<PaginatedResponse<Post>>('/api/posts', {
        params: filters,
      });

      return response.data;
    },
    placeholderData: (previousData) => previousData,
  });
}

export function usePostStatsQuery() {
  return useQuery({
    queryKey: postsKeys.stats,
    queryFn: async () => {
      const response = await api.get<PostStats>('/api/posts/stats');

      return response.data;
    },
    refetchInterval: 30_000,
  });
}

export function usePostQuery(id: number | null) {
  return useQuery({
    queryKey: id === null ? ['posts', 'detail', 'empty'] : postsKeys.detail(id),
    queryFn: async () => {
      if (id === null) {
        throw new Error('Post id is required');
      }

      const response = await api.get<Post>(`/api/posts/${id}`);

      return response.data;
    },
    enabled: id !== null,
  });
}
