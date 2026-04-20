import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { MetricsModule } from '../metrics/metrics.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BudgetAdminService } from './budget-admin.service';
import { BudgetController } from './budget.controller';
import { BudgetRepository } from './budget.repository';
import { BudgetService } from './budget.service';
import { AiBudgetRecordEntity } from './entities/ai-budget-record.entity';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([AiBudgetRecordEntity]),
    NotificationsModule,
    MetricsModule,
  ],
  controllers: [BudgetController],
  providers: [ApiKeyGuard, BudgetRepository, BudgetService, BudgetAdminService],
  exports: [BudgetRepository, BudgetService, BudgetAdminService],
})
export class BudgetModule {}
