import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { postsKeys } from '@/hooks/usePosts';
import { api, getApiErrorMessage, getInternalApiHeaders } from '@/lib/api';

interface RegeneratePostPayload {
  postId: number;
  improvementHint?: string;
}

interface ActivateVersionPayload {
  postId: number;
  versionId: string;
}

interface ActivateImagePayload {
  postId: number;
  imageId: string;
}

interface DeleteImagePayload {
  postId: number;
  imageId: string;
}

interface UploadImagePayload {
  postId: number;
  file: File;
}

function usePostVersioningInvalidation() {
  const queryClient = useQueryClient();

  async function invalidatePostQueries(postId: number): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: postsKeys.all }),
      queryClient.invalidateQueries({ queryKey: postsKeys.detail(postId) }),
      queryClient.invalidateQueries({ queryKey: postsKeys.versions(postId) }),
      queryClient.invalidateQueries({ queryKey: postsKeys.images(postId) }),
      queryClient.invalidateQueries({ queryKey: postsKeys.stats }),
    ]);
  }

  return { invalidatePostQueries };
}

export function useActivateVersionMutation() {
  const { invalidatePostQueries } = usePostVersioningInvalidation();

  return useMutation({
    mutationFn: async ({ postId, versionId }: ActivateVersionPayload) => {
      await api.patch(`/api/posts/${postId}/versions/${versionId}/activate`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Активну версію оновлено');
    },
    onSettled: async (_data, _error, variables) => {
      await invalidatePostQueries(variables.postId);
    },
  });
}

export function useRegeneratePostMutation() {
  const { invalidatePostQueries } = usePostVersioningInvalidation();

  return useMutation({
    mutationFn: async ({ postId, improvementHint }: RegeneratePostPayload) => {
      await api.post(
        `/api/internal/posts/${postId}/regenerate`,
        improvementHint ? { improvementHint } : {},
        {
          headers: getInternalApiHeaders(),
        },
      );
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: (_data, variables) => {
      if (variables.improvementHint) {
        toast.success('Покращення з AI запущено');
        return;
      }

      toast.success('Регенерацію зображення запущено');
    },
    onSettled: async (_data, _error, variables) => {
      await invalidatePostQueries(variables.postId);
    },
  });
}

export function useActivateImageMutation() {
  const { invalidatePostQueries } = usePostVersioningInvalidation();

  return useMutation({
    mutationFn: async ({ postId, imageId }: ActivateImagePayload) => {
      await api.patch(`/api/posts/${postId}/images/${imageId}/activate`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Активне зображення оновлено');
    },
    onSettled: async (_data, _error, variables) => {
      await invalidatePostQueries(variables.postId);
    },
  });
}

export function useDeleteImageMutation() {
  const { invalidatePostQueries } = usePostVersioningInvalidation();

  return useMutation({
    mutationFn: async ({ postId, imageId }: DeleteImagePayload) => {
      await api.delete(`/api/posts/${postId}/images/${imageId}`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Зображення видалено');
    },
    onSettled: async (_data, _error, variables) => {
      await invalidatePostQueries(variables.postId);
    },
  });
}

export function useUploadImageMutation() {
  const { invalidatePostQueries } = usePostVersioningInvalidation();

  return useMutation({
    mutationFn: async ({ postId, file }: UploadImagePayload) => {
      const formData = new FormData();
      formData.append('file', file);

      await api.post(`/api/posts/${postId}/images/upload`, formData);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Зображення завантажено');
    },
    onSettled: async (_data, _error, variables) => {
      await invalidatePostQueries(variables.postId);
    },
  });
}
