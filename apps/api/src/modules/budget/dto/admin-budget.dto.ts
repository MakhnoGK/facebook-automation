export interface AdminBudgetProviderSummaryDto {
  provider: string;
  spentUsd: number;
  limitUsd: number;
  utilization: number;
  recordCount: number;
  topJobName: string | null;
  topJobCostUsd: number | null;
}

export interface AdminBudgetSummaryDto {
  date: string;
  providers: AdminBudgetProviderSummaryDto[];
  totalSpentUsd: number;
  totalLimitUsd: number;
}

export interface AdminBudgetTimeseriesPointDto {
  date: string;
  provider: string;
  costUsd: number;
}

export interface AdminBudgetTimeseriesDto {
  days: number;
  points: AdminBudgetTimeseriesPointDto[];
}

export interface AdminBudgetRecordDto {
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
