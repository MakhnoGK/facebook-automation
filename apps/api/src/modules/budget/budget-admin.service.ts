import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { BudgetConfig } from '../../config/budget.config';
import { BudgetRepository } from './budget.repository';
import type {
  AdminBudgetProviderSummaryDto,
  AdminBudgetRecordDto,
  AdminBudgetSummaryDto,
  AdminBudgetTimeseriesDto,
} from './dto/admin-budget.dto';
import type { AiBudgetProvider } from './types/budget.types';

const KNOWN_PROVIDERS: AiBudgetProvider[] = ['anthropic', 'openai'];

@Injectable()
export class BudgetAdminService {
  constructor(
    private readonly budgetRepository: BudgetRepository,
    private readonly configService: ConfigService<{ budget: BudgetConfig }, true>,
  ) {}

  async getSummary(date: Date = new Date()): Promise<AdminBudgetSummaryDto> {
    const summaries = await this.budgetRepository.getDailySummaries(date);
    const summaryByProvider = new Map(
      summaries.map((summary) => [summary.provider, summary]),
    );

    const providers: AdminBudgetProviderSummaryDto[] = KNOWN_PROVIDERS.map(
      (provider) => {
        const limitUsd = this.getDailyLimit(provider);
        const match = summaryByProvider.get(provider);
        const spentUsd = match?.totalCostUsd ?? 0;

        return {
          provider,
          spentUsd,
          limitUsd,
          utilization: resolveUtilization(spentUsd, limitUsd),
          recordCount: match?.recordCount ?? 0,
          topJobName: match?.topJobName ?? null,
          topJobCostUsd: match?.topJobCostUsd ?? null,
        };
      },
    );

    const totalSpentUsd = providers.reduce(
      (sum, provider) => sum + provider.spentUsd,
      0,
    );
    const totalLimitUsd = providers.reduce(
      (sum, provider) => sum + provider.limitUsd,
      0,
    );

    return {
      date: buildDateKey(date),
      providers,
      totalSpentUsd,
      totalLimitUsd,
    };
  }

  async getTimeseries(days: number): Promise<AdminBudgetTimeseriesDto> {
    const clampedDays = Math.min(Math.max(days, 1), 90);
    const points = await this.budgetRepository.getTimeseries(clampedDays);

    return {
      days: clampedDays,
      points: points.map((point) => ({
        date: point.date,
        provider: point.provider,
        costUsd: point.costUsd,
      })),
    };
  }

  async listRecords(filters: {
    provider?: string;
    jobName?: string;
    limit?: number;
  }): Promise<AdminBudgetRecordDto[]> {
    const records = await this.budgetRepository.findRecords({
      ...(filters.provider === undefined ? {} : { provider: filters.provider }),
      ...(filters.jobName === undefined ? {} : { jobName: filters.jobName }),
      limit: filters.limit ?? 50,
    });

    return records.map((record) => ({
      id: record.id,
      provider: record.provider,
      model: record.model,
      tokensInput: record.tokensInput,
      tokensOutput: record.tokensOutput,
      webSearchCount: record.webSearchCount,
      costUsd: record.costUsd,
      jobName: record.jobName,
      jobRunId: record.jobRunId,
      operation: record.operation,
      createdAt: record.createdAt.toISOString(),
    }));
  }

  private getDailyLimit(provider: AiBudgetProvider): number {
    const budgetConfig = this.configService.get('budget', { infer: true });

    return provider === 'anthropic'
      ? budgetConfig.anthropicDailyBudgetUsd
      : budgetConfig.openaiDailyBudgetUsd;
  }
}

const resolveUtilization = (spentUsd: number, limitUsd: number): number => {
  if (limitUsd <= 0) {
    return 0;
  }

  return Math.min(spentUsd / limitUsd, 1);
};

const buildDateKey = (date: Date): string =>
  [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
