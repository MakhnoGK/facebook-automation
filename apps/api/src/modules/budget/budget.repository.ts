import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiBudgetRecordEntity } from './entities/ai-budget-record.entity';

export interface CreateBudgetRecordInput {
  provider: string;
  model?: string;
  tokensInput?: number;
  tokensOutput?: number;
  webSearchCount?: number;
  costUsd: number;
  jobName?: string;
  jobRunId?: string;
  operation?: string;
}

export interface BudgetProviderDailySummary {
  provider: string;
  totalCostUsd: number;
  recordCount: number;
  topJobName: string | null;
  topJobCostUsd: number | null;
}

export interface BudgetTimeseriesPoint {
  date: string;
  provider: string;
  costUsd: number;
}

export interface FindRecordsFilters {
  provider?: string;
  jobName?: string;
  limit?: number;
}

@Injectable()
export class BudgetRepository {
  constructor(
    @InjectRepository(AiBudgetRecordEntity)
    private readonly budgetRepository: Repository<AiBudgetRecordEntity>,
  ) {}

  async createRecord(
    input: CreateBudgetRecordInput,
  ): Promise<AiBudgetRecordEntity> {
    const record = this.budgetRepository.create({
      provider: input.provider,
      model: input.model ?? null,
      tokensInput: input.tokensInput ?? null,
      tokensOutput: input.tokensOutput ?? null,
      webSearchCount: input.webSearchCount ?? 0,
      costUsd: input.costUsd,
      jobName: input.jobName ?? null,
      jobRunId: input.jobRunId ?? null,
      operation: input.operation ?? null,
    });

    return this.budgetRepository.save(record);
  }

  async getDailySpend(provider: string, date = new Date()): Promise<number> {
    const { startOfDay, endOfDay } = buildDayRange(date);
    const result = await this.budgetRepository
      .createQueryBuilder('record')
      .select('COALESCE(SUM(record.costUsd), 0)', 'total')
      .where('record.provider = :provider', { provider })
      .andWhere('record.created_at >= :startOfDay', { startOfDay })
      .andWhere('record.created_at < :endOfDay', { endOfDay })
      .getRawOne<{ total: string }>();

    return Number(result?.total ?? '0');
  }

  async getTopJobSpend(
    provider: string,
    date = new Date(),
  ): Promise<{ jobName: string; costUsd: number } | null> {
    const { startOfDay, endOfDay } = buildDayRange(date);
    const result = await this.budgetRepository
      .createQueryBuilder('record')
      .select('record.job_name', 'jobName')
      .addSelect('COALESCE(SUM(record.costUsd), 0)', 'total')
      .where('record.provider = :provider', { provider })
      .andWhere('record.job_name IS NOT NULL')
      .andWhere('record.created_at >= :startOfDay', { startOfDay })
      .andWhere('record.created_at < :endOfDay', { endOfDay })
      .groupBy('record.job_name')
      .orderBy('total', 'DESC')
      .limit(1)
      .getRawOne<{ jobName: string; total: string }>();

    if (!result?.jobName) {
      return null;
    }

    return {
      jobName: result.jobName,
      costUsd: Number(result.total),
    };
  }

  async getDailySummaries(
    date = new Date(),
  ): Promise<BudgetProviderDailySummary[]> {
    const { startOfDay, endOfDay } = buildDayRange(date);

    const perProvider = await this.budgetRepository
      .createQueryBuilder('record')
      .select('record.provider', 'provider')
      .addSelect('COALESCE(SUM(record.costUsd), 0)', 'total')
      .addSelect('COUNT(record.id)', 'recordCount')
      .where('record.created_at >= :startOfDay', { startOfDay })
      .andWhere('record.created_at < :endOfDay', { endOfDay })
      .groupBy('record.provider')
      .getRawMany<{ provider: string; total: string; recordCount: string }>();

    const summaries: BudgetProviderDailySummary[] = await Promise.all(
      perProvider.map(async (row) => {
        const topJob = await this.getTopJobSpend(row.provider, date);
        return {
          provider: row.provider,
          totalCostUsd: Number(row.total),
          recordCount: Number(row.recordCount),
          topJobName: topJob?.jobName ?? null,
          topJobCostUsd: topJob?.costUsd ?? null,
        };
      }),
    );

    return summaries;
  }

  async getTimeseries(days: number): Promise<BudgetTimeseriesPoint[]> {
    const clampedDays = Math.min(Math.max(days, 1), 90);
    const now = new Date();
    const rangeStart = new Date(now);
    rangeStart.setDate(rangeStart.getDate() - (clampedDays - 1));
    rangeStart.setHours(0, 0, 0, 0);

    const rows = await this.budgetRepository
      .createQueryBuilder('record')
      .select("to_char(record.created_at, 'YYYY-MM-DD')", 'date')
      .addSelect('record.provider', 'provider')
      .addSelect('COALESCE(SUM(record.costUsd), 0)', 'total')
      .where('record.created_at >= :rangeStart', { rangeStart })
      .groupBy('date')
      .addGroupBy('record.provider')
      .orderBy('date', 'ASC')
      .getRawMany<{ date: string; provider: string; total: string }>();

    return rows.map((row) => ({
      date: row.date,
      provider: row.provider,
      costUsd: Number(row.total),
    }));
  }

  async findRecords(
    filters: FindRecordsFilters = {},
  ): Promise<AiBudgetRecordEntity[]> {
    const qb = this.budgetRepository
      .createQueryBuilder('record')
      .orderBy('record.created_at', 'DESC')
      .take(filters.limit ?? 50);

    if (filters.provider !== undefined) {
      qb.andWhere('record.provider = :provider', { provider: filters.provider });
    }

    if (filters.jobName !== undefined) {
      qb.andWhere('record.job_name = :jobName', { jobName: filters.jobName });
    }

    return qb.getMany();
  }
}

const buildDayRange = (date: Date): { startOfDay: Date; endOfDay: Date } => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  return { startOfDay, endOfDay };
};
