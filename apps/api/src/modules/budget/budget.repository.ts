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
}

const buildDayRange = (date: Date): { startOfDay: Date; endOfDay: Date } => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  return { startOfDay, endOfDay };
};
