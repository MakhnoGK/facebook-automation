import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiUsageService } from './api-usage.service';
import type { ApiUsageEntity } from './entities/api-usage.entity';
import { RecordApiUsageDto } from './dto/record-api-usage.dto';

@Controller('api-usage')
export class ApiUsageController {
  constructor(private readonly apiUsageService: ApiUsageService) {}

  @Post()
  async recordUsage(
    @Body() dto: RecordApiUsageDto,
  ): Promise<ApiUsageEntity> {
    return this.apiUsageService.recordUsage(dto);
  }

  @Get('daily/:provider')
  async getDailyTotal(@Param('provider') provider: string): Promise<number> {
    return this.apiUsageService.getDailyTotal(provider);
  }

  @Get('monthly/:provider')
  async getMonthlyTotal(@Param('provider') provider: string): Promise<number> {
    return this.apiUsageService.getMonthlyTotal(provider);
  }
}
