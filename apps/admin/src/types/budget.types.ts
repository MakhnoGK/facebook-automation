export interface BudgetProviderSummary {
  provider: string;
  spentUsd: number;
  limitUsd: number;
  utilization: number;
  recordCount: number;
  topJobName: string | null;
  topJobCostUsd: number | null;
}

export interface BudgetSummary {
  date: string;
  providers: BudgetProviderSummary[];
  totalSpentUsd: number;
  totalLimitUsd: number;
}

export interface BudgetTimeseriesPoint {
  date: string;
  provider: string;
  costUsd: number;
}

export interface BudgetTimeseries {
  days: number;
  points: BudgetTimeseriesPoint[];
}

export interface BudgetRecord {
  id: string;
  provider: string;
  model: string | null;
  tokensInput: number | null;
  tokensOutput: number | null;
  webSearchCount: number;
  costUsd: number;
  jobName: string | null;
  jobRunId: string | null;
  operation: string | null;
  createdAt: string;
}

export interface BudgetRecordsFilters {
  provider?: string;
  jobName?: string;
  limit?: number;
}
