import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  PaginatedResponse,
  Post,
  PostContentVersion,
  PostImage,
  PostStats,
  PostsQueryFilters,
} from '@/types/post.types';
import { PostStatus } from '@/types/post.types';

export const postsKeys = {
  all: ['posts'] as const,
  list: (filters: PostsQueryFilters) => ['posts', filters] as const,
  detail: (id: number) => ['posts', 'detail', id] as const,
  versions: (id: number) => ['posts', 'versions', id] as const,
  images: (id: number) => ['posts', 'images', id] as const,
  stats: ['posts', 'stats'] as const,
};

export function usePostsQuery(filters: PostsQueryFilters) {
  return useQuery({
    queryKey: postsKeys.list(filters),
    queryFn: async () => {
      const response = await api.get<PaginatedResponse<Post>>('/api/posts', {
        params: {
          ...filters,
          includeCounts: filters.includeCounts ?? true,
        },
      });

      return response.data;
    },
    placeholderData: (previousData) => previousData,
    refetchInterval:
      filters.status === PostStatus.PENDING_REVIEW ? 15_000 : false,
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

export function usePostVersionsQuery(id: number | null) {
  return useQuery({
    queryKey: id === null ? ['posts', 'versions', 'empty'] : postsKeys.versions(id),
    queryFn: async () => {
      if (id === null) {
        throw new Error('Post id is required');
      }

      const response = await api.get<PostContentVersion[]>(`/api/posts/${id}/versions`);

      return response.data;
    },
    enabled: id !== null,
  });
}

export function usePostImagesQuery(id: number | null) {
  return useQuery({
    queryKey: id === null ? ['posts', 'images', 'empty'] : postsKeys.images(id),
    queryFn: async () => {
      if (id === null) {
        throw new Error('Post id is required');
      }

      const response = await api.get<PostImage[]>(`/api/posts/${id}/images`);

      return response.data;
    },
    enabled: id !== null,
  });
}
