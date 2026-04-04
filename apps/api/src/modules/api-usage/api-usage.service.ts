import { Injectable } from '@nestjs/common';
import type { ApiUsageEntity } from './entities/api-usage.entity';
import { ApiUsageRepository } from './api-usage.repository';
import type { RecordApiUsageDto } from './dto/record-api-usage.dto';

@Injectable()
export class ApiUsageService {
  constructor(private readonly apiUsageRepository: ApiUsageRepository) {}

  async recordUsage(dto: RecordApiUsageDto): Promise<ApiUsageEntity> {
    return this.apiUsageRepository.saveUsage(dto);
  }

  async getDailyTotal(provider: string): Promise<number> {
    return this.apiUsageRepository.getDailyTotal(provider);
  }

  async getMonthlyTotal(provider: string): Promise<number> {
    return this.apiUsageRepository.getMonthlyTotal(provider);
  }
}
