import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { jobsApi } from '@/api/jobs';
import { getApiErrorMessage } from '@/lib/api';
import type {
  JobRunDetail,
  JobRunListItem,
  JobSummary,
  ListRunsFilters,
} from '@/types/jobs.types';

export const jobKeys = {
  all: ['jobs'] as const,
  list: () => ['jobs', 'list'] as const,
  detail: (name: string) => ['jobs', 'detail', name] as const,
  runs: (name: string, filters: ListRunsFilters) =>
    ['jobs', 'runs', name, filters] as const,
  runDetail: (name: string, runId: string) =>
    ['jobs', 'run-detail', name, runId] as const,
};

const JOBS_REFRESH_INTERVAL_MS = 5_000;
const RUN_DETAIL_REFRESH_INTERVAL_MS = 3_000;

export function useJobsQuery() {
  return useQuery<JobSummary[]>({
    queryKey: jobKeys.list(),
    queryFn: jobsApi.list,
    refetchInterval: JOBS_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });
}

export function useJobRunsQuery(
  name: string | null,
  filters: ListRunsFilters = {},
) {
  return useQuery<JobRunListItem[]>({
    queryKey: name === null ? ['jobs', 'runs', 'empty'] : jobKeys.runs(name, filters),
    queryFn: async () => {
      if (name === null) {
        return [];
      }
      return jobsApi.listRuns(name, filters);
    },
    enabled: name !== null,
    refetchInterval: JOBS_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });
}

export function useJobRunDetailQuery(
  name: string | null,
  runId: string | null,
) {
  return useQuery<JobRunDetail>({
    queryKey:
      name === null || runId === null
        ? ['jobs', 'run-detail', 'empty']
        : jobKeys.runDetail(name, runId),
    queryFn: async () => {
      if (name === null || runId === null) {
        throw new Error('Job name and run id are required');
      }
      return jobsApi.getRunDetails(name, runId);
    },
    enabled: name !== null && runId !== null,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) {
        return RUN_DETAIL_REFRESH_INTERVAL_MS;
      }
      const stillActive =
        data.status === 'queued' || data.status === 'running';
      return stillActive ? RUN_DETAIL_REFRESH_INTERVAL_MS : false;
    },
    refetchIntervalInBackground: false,
  });
}

function useInvalidateJobLists(name: string) {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: jobKeys.list() }),
      queryClient.invalidateQueries({ queryKey: jobKeys.detail(name) }),
      queryClient.invalidateQueries({ queryKey: ['jobs', 'runs', name] }),
    ]);
  };
}

export function useRunJobMutation(name: string) {
  const invalidate = useInvalidateJobLists(name);

  return useMutation({
    mutationFn: (payload?: Record<string, unknown>) =>
      jobsApi.runNow(name, payload),
    onSuccess: () => {
      toast.success(`Job "${name}" enqueued`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSettled: invalidate,
  });
}

export function useFreezeJobMutation(name: string) {
  const invalidate = useInvalidateJobLists(name);

  return useMutation({
    mutationFn: () => jobsApi.freeze(name),
    onSuccess: () => {
      toast.success(`Job "${name}" frozen`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSettled: invalidate,
  });
}

export function useUnfreezeJobMutation(name: string) {
  const invalidate = useInvalidateJobLists(name);

  return useMutation({
    mutationFn: () => jobsApi.unfreeze(name),
    onSuccess: () => {
      toast.success(`Job "${name}" unfrozen`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSettled: invalidate,
  });
}

export function useCancelRunMutation(name: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ runId, reason }: { runId: string; reason: string }) =>
      jobsApi.cancelRun(name, runId, reason),
    onSuccess: (run) => {
      toast.success('Run cancelled');
      queryClient.setQueryData(jobKeys.runDetail(name, run.id), run);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
    onSettled: async (_run, _error, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: jobKeys.list() }),
        queryClient.invalidateQueries({ queryKey: jobKeys.detail(name) }),
        queryClient.invalidateQueries({ queryKey: ['jobs', 'runs', name] }),
        queryClient.invalidateQueries({
          queryKey: jobKeys.runDetail(name, variables.runId),
        }),
      ]);
    },
  });
}
