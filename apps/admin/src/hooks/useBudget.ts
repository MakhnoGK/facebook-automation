import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { budgetApi } from '@/api/budget';
import type {
  BudgetRecord,
  BudgetRecordsFilters,
  BudgetSummary,
  BudgetTimeseries,
} from '@/types/budget.types';

export const budgetKeys = {
  all: ['budget'] as const,
  summary: (date?: string) => ['budget', 'summary', date ?? 'today'] as const,
  timeseries: (days: number) => ['budget', 'timeseries', days] as const,
  records: (filters: BudgetRecordsFilters) =>
    ['budget', 'records', filters] as const,
};

const BUDGET_REFRESH_INTERVAL_MS = 60_000;

export function useBudgetSummaryQuery(date?: string) {
  return useQuery<BudgetSummary>({
    queryKey: budgetKeys.summary(date),
    queryFn: () => budgetApi.summary(date),
    refetchInterval: BUDGET_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });
}

export function useBudgetTimeseriesQuery(days = 7) {
  return useQuery<BudgetTimeseries>({
    queryKey: budgetKeys.timeseries(days),
    queryFn: () => budgetApi.timeseries(days),
    refetchInterval: BUDGET_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });
}

export function useBudgetRecordsQuery(filters: BudgetRecordsFilters = {}) {
  return useQuery<BudgetRecord[]>({
    queryKey: budgetKeys.records(filters),
    queryFn: () => budgetApi.records(filters),
    refetchInterval: BUDGET_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    placeholderData: keepPreviousData,
  });
}
