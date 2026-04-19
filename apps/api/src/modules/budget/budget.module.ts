import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MetricsModule } from '../metrics/metrics.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BudgetRepository } from './budget.repository';
import { BudgetService } from './budget.service';
import { AiBudgetRecordEntity } from './entities/ai-budget-record.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([AiBudgetRecordEntity]),
    NotificationsModule,
    MetricsModule,
  ],
  providers: [BudgetRepository, BudgetService],
  exports: [BudgetRepository, BudgetService],
})
export class BudgetModule {}
