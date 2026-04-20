import { api } from '@/lib/api';
import type {
  JobRunDetail,
  JobRunListItem,
  JobSummary,
  ListRunsFilters,
} from '@/types/jobs.types';

export const jobsApi = {
  list: async (): Promise<JobSummary[]> => {
    const response = await api.get<JobSummary[]>('/api/jobs');
    return response.data;
  },
  get: async (name: string): Promise<JobSummary> => {
    const response = await api.get<JobSummary>(`/api/jobs/${name}`);
    return response.data;
  },
  listRuns: async (
    name: string,
    filters: ListRunsFilters = {},
  ): Promise<JobRunListItem[]> => {
    const response = await api.get<JobRunListItem[]>(
      `/api/jobs/${name}/runs`,
      {
        params: filters,
      },
    );
    return response.data;
  },
  getRunDetails: async (
    name: string,
    runId: string,
  ): Promise<JobRunDetail> => {
    const response = await api.get<JobRunDetail>(
      `/api/jobs/${name}/runs/${runId}`,
    );
    return response.data;
  },
  runNow: async (
    name: string,
    payload?: Record<string, unknown>,
  ): Promise<{ jobRunId: string }> => {
    const response = await api.post<{ jobRunId: string }>(
      `/api/jobs/${name}/run`,
      payload === undefined ? {} : { payload },
    );
    return response.data;
  },
  freeze: async (name: string): Promise<JobSummary> => {
    const response = await api.post<JobSummary>(`/api/jobs/${name}/freeze`);
    return response.data;
  },
  unfreeze: async (name: string): Promise<JobSummary> => {
    const response = await api.post<JobSummary>(`/api/jobs/${name}/unfreeze`);
    return response.data;
  },
  cancelRun: async (
    name: string,
    runId: string,
    reason: string,
  ): Promise<JobRunDetail> => {
    const response = await api.post<JobRunDetail>(
      `/api/jobs/${name}/runs/${runId}/cancel`,
      { reason },
    );
    return response.data;
  },
};
