import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '@/lib/api';
import type { WorkflowRun, WorkflowRunStatus } from '@/types/workflow.types';

export const workflowKeys = {
  all: ['workflows'] as const,
  list: (status?: WorkflowRunStatus) => ['workflows', 'list', status ?? 'all'] as const,
  detail: (id: number) => ['workflows', 'detail', id] as const,
};

export function useWorkflowsQuery(status?: WorkflowRunStatus) {
  return useQuery({
    queryKey: workflowKeys.list(status),
    queryFn: async () => {
      const response = await api.get<WorkflowRun[]>('/api/workflows', {
        params: status ? { status } : undefined,
      });

      return response.data;
    },
    placeholderData: (previousData) => previousData,
  });
}

export function useWorkflowQuery(id: number | null) {
  return useQuery({
    queryKey: id === null ? ['workflows', 'detail', 'empty'] : workflowKeys.detail(id),
    queryFn: async () => {
      if (id === null) {
        throw new Error('Workflow id is required');
      }

      const response = await api.get<WorkflowRun>(`/api/workflows/${id}/details`);

      return response.data;
    },
    enabled: id !== null,
  });
}

export function useCancelWorkflowMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason: string }) => {
      const response = await api.post<WorkflowRun>(`/api/workflows/${id}/cancel`, {
        reason,
      });

      return response.data;
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: () => {
      toast.success('Workflow cancelled');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: workflowKeys.all });
    },
  });
}

export function useResumeWorkflowMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.post<{ resumeToken: string }>(
        `/api/workflows/${id}/resume`,
      );

      return { id, resumeToken: response.data.resumeToken };
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSuccess: ({ id }) => {
      toast.success('Resume token issued');
      void queryClient.invalidateQueries({ queryKey: workflowKeys.detail(id) });
    },
  });
}
