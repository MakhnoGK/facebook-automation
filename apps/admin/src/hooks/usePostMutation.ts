import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '@/lib/api';
import { postsKeys } from '@/hooks/usePosts';
import { PostStatus } from '@/types/post.types';
import type {
  CreateManualPostPayload,
  PaginatedResponse,
  Post,
  PostStats,
  PostsQueryFilters,
  UpdatePostPayload,
} from '@/types/post.types';

interface RejectPayload {
  post: Post;
  reason?: string;
}

interface MutationContext {
  listSnapshots: Array<readonly [readonly unknown[], PaginatedResponse<Post> | undefined]>;
  detailSnapshots: Array<readonly [readonly unknown[], Post | undefined]>;
  statsSnapshot: PostStats | undefined;
}

interface PublishPostResponse {
  status: 'published' | 'fb_rejected' | 'fb_failed';
  fbPostId?: string;
}

function isPostsListQueryKey(
  queryKey: readonly unknown[],
): queryKey is ReturnType<typeof postsKeys.list> {
  return (
    queryKey[0] === 'posts' &&
    queryKey.length === 2 &&
    typeof queryKey[1] === 'object' &&
    queryKey[1] !== null
  );
}

function matchesPostFilters(post: Post, filters: PostsQueryFilters): boolean {
  if (filters.status && post.status !== filters.status) {
    return false;
  }

  if (filters.sourceName && post.sourceName !== filters.sourceName) {
    return false;
  }

  if (
    filters.recommendation &&
    post.scorerRecommendation !== filters.recommendation
  ) {
    return false;
  }

  if (
    filters.suggestedForGroups !== undefined &&
    post.suggestedForGroups !== filters.suggestedForGroups
  ) {
    return false;
  }

  return true;
}

function updatePostsListCache(
  current: PaginatedResponse<Post> | undefined,
  filters: PostsQueryFilters,
  nextPost: Post,
): PaginatedResponse<Post> | undefined {
  if (!current) {
    return current;
  }

  const existingPost = current.data.find((post) => post.id === nextPost.id);

  if (!existingPost) {
    return current;
  }

  const updatedData = current.data
    .map((post) => (post.id === nextPost.id ? nextPost : post))
    .filter((post) => matchesPostFilters(post, filters));

  const totalDelta =
    matchesPostFilters(existingPost, filters) && !matchesPostFilters(nextPost, filters)
      ? -1
      : 0;

  return {
    data: updatedData,
    meta: {
      ...current.meta,
      total: Math.max(0, current.meta.total + totalDelta),
      totalPages: Math.max(
        1,
        Math.ceil(Math.max(0, current.meta.total + totalDelta) / current.meta.limit),
      ),
    },
  };
}

function updateStatsCache(
  current: PostStats | undefined,
  previousStatus: PostStatus,
  nextStatus: PostStatus,
): PostStats | undefined {
  if (!current || previousStatus === nextStatus) {
    return current;
  }

  const nextStats = { ...current };

  if (previousStatus === PostStatus.PENDING_REVIEW) {
    nextStats.pendingReview = Math.max(0, nextStats.pendingReview - 1);
  }

  if (previousStatus === PostStatus.APPROVED) {
    nextStats.approved = Math.max(0, nextStats.approved - 1);
  }

  if (previousStatus === PostStatus.PUBLISHED) {
    nextStats.published = Math.max(0, nextStats.published - 1);
  }

  if (previousStatus === PostStatus.REJECTED) {
    nextStats.rejected = Math.max(0, nextStats.rejected - 1);
  }

  if (nextStatus === PostStatus.PENDING_REVIEW) {
    nextStats.pendingReview += 1;
  }

  if (nextStatus === PostStatus.APPROVED) {
    nextStats.approved += 1;
  }

  if (nextStatus === PostStatus.PUBLISHED) {
    nextStats.published += 1;
  }

  if (nextStatus === PostStatus.REJECTED) {
    nextStats.rejected += 1;
  }

  return nextStats;
}

function usePostCacheUpdater() {
  const queryClient = useQueryClient();

  async function snapshotCaches(): Promise<MutationContext> {
    await Promise.all([
      queryClient.cancelQueries({ queryKey: postsKeys.all }),
      queryClient.cancelQueries({ queryKey: postsKeys.stats }),
    ]);

    return {
      listSnapshots: queryClient.getQueriesData<PaginatedResponse<Post>>({
        queryKey: postsKeys.all,
      }),
      detailSnapshots: queryClient.getQueriesData<Post>({
        queryKey: ['posts', 'detail'],
      }),
      statsSnapshot: queryClient.getQueryData<PostStats>(postsKeys.stats),
    };
  }

  function applyOptimisticPost(nextPost: Post, previousStatus: PostStatus): void {
    const listSnapshots = queryClient.getQueriesData<PaginatedResponse<Post>>({
      queryKey: postsKeys.all,
    });

    for (const [queryKey] of listSnapshots) {
      if (!isPostsListQueryKey(queryKey)) {
        continue;
      }

      queryClient.setQueryData<PaginatedResponse<Post>>(queryKey, (current) =>
        updatePostsListCache(current, queryKey[1], nextPost),
      );
    }

    queryClient.setQueryData(postsKeys.detail(nextPost.id), nextPost);
    queryClient.setQueryData<PostStats | undefined>(postsKeys.stats, (current) =>
      updateStatsCache(current, previousStatus, nextPost.status),
    );
  }

  function rollback(context: MutationContext | undefined): void {
    if (!context) {
      return;
    }

    for (const [queryKey, data] of context.listSnapshots) {
      queryClient.setQueryData(queryKey, data);
    }

    for (const [queryKey, data] of context.detailSnapshots) {
      queryClient.setQueryData(queryKey, data);
    }

    queryClient.setQueryData(postsKeys.stats, context.statsSnapshot);
  }

  async function invalidateAll(): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: postsKeys.all }),
      queryClient.invalidateQueries({ queryKey: ['posts', 'detail'] }),
      queryClient.invalidateQueries({ queryKey: postsKeys.stats }),
    ]);
  }

  return {
    snapshotCaches,
    applyOptimisticPost,
    rollback,
    invalidateAll,
  };
}

export function useApproveMutation() {
  const { snapshotCaches, applyOptimisticPost, rollback, invalidateAll } =
    usePostCacheUpdater();

  return useMutation({
    mutationFn: async (post: Post) => {
      const response = await api.patch<Post>(`/api/posts/${post.id}/approve`);

      return {
        previousPost: post,
        nextPost: response.data,
      };
    },
    onMutate: async (post) => {
      const context = await snapshotCaches();

      applyOptimisticPost(
        {
          ...post,
          status: PostStatus.APPROVED,
        },
        post.status,
      );

      return context;
    },
    onError: (error, _variables, context) => {
      rollback(context);
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Approved');
    },
    onSettled: async () => {
      await invalidateAll();
    },
  });
}

export function useRejectMutation() {
  const { snapshotCaches, applyOptimisticPost, rollback, invalidateAll } =
    usePostCacheUpdater();

  return useMutation({
    mutationFn: async ({ post, reason }: RejectPayload) => {
      const response = await api.patch<Post>(`/api/posts/${post.id}/reject`, {
        reason,
      });

      return {
        previousPost: post,
        nextPost: response.data,
      };
    },
    onMutate: async ({ post }) => {
      const context = await snapshotCaches();

      applyOptimisticPost(
        {
          ...post,
          status: PostStatus.REJECTED,
        },
        post.status,
      );

      return context;
    },
    onError: (error, _variables, context) => {
      rollback(context);
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Rejected');
    },
    onSettled: async () => {
      await invalidateAll();
    },
  });
}

export function useUpdatePostMutation() {
  const { snapshotCaches, applyOptimisticPost, rollback, invalidateAll } =
    usePostCacheUpdater();

  return useMutation({
    mutationFn: async ({
      post,
      payload,
    }: {
      post: Post;
      payload: UpdatePostPayload;
    }) => {
      const response = await api.patch<Post>(`/api/posts/${post.id}`, payload);

      return {
        previousPost: post,
        nextPost: response.data,
      };
    },
    onMutate: async ({ post, payload }) => {
      const context = await snapshotCaches();

      applyOptimisticPost(
        {
          ...post,
          generatedText: payload.generatedText ?? post.generatedText,
          imagePrompt:
            payload.imagePrompt === undefined ? post.imagePrompt : payload.imagePrompt,
          scheduledAt:
            payload.scheduledAt === undefined
              ? post.scheduledAt
              : payload.scheduledAt,
        },
        post.status,
      );

      return context;
    },
    onError: (error, _variables, context) => {
      rollback(context);
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Saved');
    },
    onSettled: async () => {
      await invalidateAll();
    },
  });
}

export function usePublishMutation() {
  const { invalidateAll } = usePostCacheUpdater();

  return useMutation({
    mutationFn: async (post: Post) => {
      const response = await api.post<PublishPostResponse>(
        `/api/posts/${post.id}/publish`,
      );

      return response.data;
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: (result) => {
      if (result.status === 'published') {
        if (result.fbPostId?.startsWith('mock_')) {
          toast.success(`Published (mock) ✓ ID: ${result.fbPostId}`);
          return;
        }

        toast.success('Published to Facebook! 🎉');
        return;
      }

      if (result.status === 'fb_rejected') {
        toast.error('Facebook rejected this post');
        return;
      }

      toast.error('Facebook API error — check Telegram');
    },
    onSettled: async () => {
      await invalidateAll();
    },
  });
}

export function useCreateManualPostMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateManualPostPayload) => {
      const response = await api.post<Post>('/api/posts/manual', payload);

      return response.data;
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Пост створено — очікуйте результату генерації');
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: postsKeys.all }),
        queryClient.invalidateQueries({ queryKey: postsKeys.stats }),
      ]);
    },
  });
}
