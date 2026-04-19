export type AiBudgetProvider = 'anthropic' | 'openai';

export interface BudgetUsage {
  tokensInput?: number;
  tokensOutput?: number;
  webSearchCount?: number;
  costUsd: number;
}

export interface BudgetTrackRequest {
  provider: AiBudgetProvider;
  operation: string;
  jobName?: string;
  jobRunId?: string;
  model?: string;
}

export interface BudgetTrackResult<T> {
  result: T;
  usage: BudgetUsage;
}
