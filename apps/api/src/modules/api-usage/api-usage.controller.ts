import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { ApiUsageService } from './api-usage.service';
import { RecordApiUsageDto } from './dto/record-api-usage.dto';
import { DailyTotalQueryDto } from './dto/daily-total-query.dto';

@Controller('usage')
export class ApiUsageController {
  constructor(private readonly apiUsageService: ApiUsageService) {}

  @Post()
  @UseGuards(ApiKeyGuard)
  @HttpCode(HttpStatus.CREATED)
  async recordUsage(@Body() dto: RecordApiUsageDto): Promise<{ id: number }> {
    const usage = await this.apiUsageService.recordUsage(dto);

    return { id: usage.id };
  }

  @Get('daily-total')
  @UseGuards(ApiKeyGuard)
  async getDailyTotal(
    @Query() query: DailyTotalQueryDto,
  ): Promise<{ provider: string; totalCost: number; date: string }> {
    const totalCost = await this.apiUsageService.getDailyTotal(query.provider);

    return {
      provider: query.provider,
      totalCost,
      date: new Date().toISOString().slice(0, 10),
    };
  }
}
