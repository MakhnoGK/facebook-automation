import { registerAs } from '@nestjs/config';

export interface BudgetConfig {
  anthropicDailyBudgetUsd: number;
  openaiDailyBudgetUsd: number;
}

export const budgetConfig = registerAs(
  'budget',
  (): BudgetConfig => ({
    anthropicDailyBudgetUsd: parseNumber(
      process.env['ANTHROPIC_DAILY_BUDGET_USD'],
      10,
    ),
    openaiDailyBudgetUsd: parseNumber(
      process.env['OPENAI_DAILY_BUDGET_USD'],
      2,
    ),
  }),
);

const parseNumber = (value: string | undefined, fallback: number): number => {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }

  const parsed = Number.parseFloat(value);

  return Number.isNaN(parsed) ? fallback : parsed;
};
