import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { BudgetAdminService } from './budget-admin.service';
import {
  AdminBudgetRecordsQueryDto,
  AdminBudgetSummaryQueryDto,
  AdminBudgetTimeseriesQueryDto,
} from './dto/admin-budget-query.dto';
import type {
  AdminBudgetRecordDto,
  AdminBudgetSummaryDto,
  AdminBudgetTimeseriesDto,
} from './dto/admin-budget.dto';

@ApiTags('budget')
@ApiBearerAuth()
@UseGuards(ApiKeyGuard)
@Controller('budget')
export class BudgetController {
  constructor(private readonly budgetAdminService: BudgetAdminService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get daily budget summary across providers' })
  async getSummary(
    @Query() query: AdminBudgetSummaryQueryDto,
  ): Promise<AdminBudgetSummaryDto> {
    const date = query.date === undefined ? new Date() : new Date(query.date);
    return this.budgetAdminService.getSummary(date);
  }

  @Get('timeseries')
  @ApiOperation({ summary: 'Get budget spend timeseries for a window' })
  async getTimeseries(
    @Query() query: AdminBudgetTimeseriesQueryDto,
  ): Promise<AdminBudgetTimeseriesDto> {
    return this.budgetAdminService.getTimeseries(query.days ?? 7);
  }

  @Get('records')
  @ApiOperation({ summary: 'List recent AI budget records' })
  async listRecords(
    @Query() query: AdminBudgetRecordsQueryDto,
  ): Promise<AdminBudgetRecordDto[]> {
    return this.budgetAdminService.listRecords({
      ...(query.provider === undefined ? {} : { provider: query.provider }),
      ...(query.jobName === undefined ? {} : { jobName: query.jobName }),
      limit: query.limit ?? 50,
    });
  }
}
