import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiUsageEntity } from './entities/api-usage.entity';
import type { RecordApiUsageDto } from './dto/record-api-usage.dto';

@Injectable()
export class ApiUsageRepository {
  constructor(
    @InjectRepository(ApiUsageEntity)
    private readonly apiUsageRepository: Repository<ApiUsageEntity>,
  ) {}

  async saveUsage(dto: RecordApiUsageDto): Promise<ApiUsageEntity> {
    const apiUsage = this.apiUsageRepository.create({
      provider: dto.provider,
      model: dto.model,
      operation: dto.operation,
      inputTokens: dto.inputTokens ?? null,
      outputTokens: dto.outputTokens ?? null,
      costUsd: dto.costUsd,
      postId: dto.postId ?? null,
      workflowRunId: dto.workflowRunId ?? null,
    });

    return this.apiUsageRepository.save(apiUsage);
  }

  async getDailyTotal(provider: string): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    return this.sumCostWithinRange(provider, startOfDay, endOfDay);
  }

  async getMonthlyTotal(provider: string): Promise<number> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const endOfMonth = new Date(startOfMonth);
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);

    return this.sumCostWithinRange(provider, startOfMonth, endOfMonth);
  }

  private async sumCostWithinRange(
    provider: string,
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    const result = await this.apiUsageRepository
      .createQueryBuilder('apiUsage')
      .select('COALESCE(SUM(apiUsage.costUsd), 0)', 'total')
      .where('apiUsage.provider = :provider', { provider })
      .andWhere('apiUsage.created_at >= :startDate', { startDate })
      .andWhere('apiUsage.created_at < :endDate', { endDate })
      .getRawOne<{ total: string }>();

    return Number(result?.total ?? '0');
  }
}
