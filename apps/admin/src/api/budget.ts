import { api } from '@/lib/api';
import type {
  BudgetRecord,
  BudgetRecordsFilters,
  BudgetSummary,
  BudgetTimeseries,
} from '@/types/budget.types';

export const budgetApi = {
  summary: async (date?: string): Promise<BudgetSummary> => {
    const response = await api.get<BudgetSummary>('/api/budget/summary', {
      params: date ? { date } : undefined,
    });
    return response.data;
  },
  timeseries: async (days = 7): Promise<BudgetTimeseries> => {
    const response = await api.get<BudgetTimeseries>('/api/budget/timeseries', {
      params: { days },
    });
    return response.data;
  },
  records: async (filters: BudgetRecordsFilters = {}): Promise<BudgetRecord[]> => {
    const response = await api.get<BudgetRecord[]>('/api/budget/records', {
      params: filters,
    });
    return response.data;
  },
};
