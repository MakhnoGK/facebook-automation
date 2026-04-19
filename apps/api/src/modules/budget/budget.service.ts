import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationLevel } from '@facebook-automation/shared';
import { MetricsService } from '../metrics/metrics.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BudgetRepository } from './budget.repository';
import { BudgetExhaustedError } from './errors/budget-exhausted.error';
import type {
  AiBudgetProvider,
  BudgetTrackRequest,
  BudgetTrackResult,
  BudgetUsage,
} from './types/budget.types';
import type { BudgetConfig } from '../../config/budget.config';

@Injectable()
export class BudgetService {
  private readonly thresholds = [0.5, 0.8, 0.95, 1];

  constructor(
    private readonly budgetRepository: BudgetRepository,
    private readonly notificationsService: NotificationsService,
    private readonly metricsService: MetricsService,
    private readonly configService: ConfigService<{ budget: BudgetConfig }, true>,
  ) {}

  async ensureWithinBudget(provider: AiBudgetProvider): Promise<void> {
    const currentSpendUsd = await this.budgetRepository.getDailySpend(provider);
    const dailyLimitUsd = this.getDailyLimit(provider);

    this.metricsService.updateBudgetUtilization(
      provider,
      resolveBudgetRatio(currentSpendUsd, dailyLimitUsd),
    );

    if (currentSpendUsd >= dailyLimitUsd) {
      throw new BudgetExhaustedError(provider, currentSpendUsd, dailyLimitUsd);
    }
  }

  async track<T>(
    request: BudgetTrackRequest,
    operation: () => Promise<BudgetTrackResult<T>>,
  ): Promise<T> {
    await this.ensureWithinBudget(request.provider);
    const trackedResult = await operation();

    await this.recordUsage(request, trackedResult.usage);

    return trackedResult.result;
  }

  async recordUsage(
    request: BudgetTrackRequest,
    usage: BudgetUsage,
  ): Promise<void> {
    await this.budgetRepository.createRecord({
      provider: request.provider,
      costUsd: usage.costUsd,
      operation: request.operation,
      ...(request.model !== undefined ? { model: request.model } : {}),
      ...(usage.tokensInput !== undefined
        ? { tokensInput: usage.tokensInput }
        : {}),
      ...(usage.tokensOutput !== undefined
        ? { tokensOutput: usage.tokensOutput }
        : {}),
      ...(usage.webSearchCount !== undefined
        ? { webSearchCount: usage.webSearchCount }
        : {}),
      ...(request.jobName !== undefined ? { jobName: request.jobName } : {}),
      ...(request.jobRunId !== undefined ? { jobRunId: request.jobRunId } : {}),
    });

    this.metricsService.recordBudgetUsage({
      provider: request.provider,
      costUsd: usage.costUsd,
      ...(request.jobName !== undefined ? { jobName: request.jobName } : {}),
      ...(usage.tokensInput !== undefined
        ? { tokensInput: usage.tokensInput }
        : {}),
      ...(usage.tokensOutput !== undefined
        ? { tokensOutput: usage.tokensOutput }
        : {}),
      ...(usage.webSearchCount !== undefined
        ? { webSearchCount: usage.webSearchCount }
        : {}),
    });

    const currentSpendUsd = await this.budgetRepository.getDailySpend(
      request.provider,
    );
    const dailyLimitUsd = this.getDailyLimit(request.provider);

    this.metricsService.updateBudgetUtilization(
      request.provider,
      resolveBudgetRatio(currentSpendUsd, dailyLimitUsd),
    );

    await this.sendThresholdAlerts(request.provider, currentSpendUsd, dailyLimitUsd);
  }

  async getDailySpend(provider: AiBudgetProvider): Promise<number> {
    return this.budgetRepository.getDailySpend(provider);
  }

  private getDailyLimit(provider: AiBudgetProvider): number {
    const budgetConfig = this.configService.get('budget', { infer: true });

    return provider === 'anthropic'
      ? budgetConfig.anthropicDailyBudgetUsd
      : budgetConfig.openaiDailyBudgetUsd;
  }

  private async sendThresholdAlerts(
    provider: AiBudgetProvider,
    currentSpendUsd: number,
    dailyLimitUsd: number,
  ): Promise<void> {
    const ratio = resolveBudgetRatio(currentSpendUsd, dailyLimitUsd);
    const dateKey = buildDateKey(new Date());
    const topJob = await this.budgetRepository.getTopJobSpend(provider);

    for (const threshold of this.thresholds) {
      if (ratio < threshold) {
        continue;
      }

      const percentage = Math.round(threshold * 100);
      await this.notificationsService.notify({
        eventKey: `budget.threshold_${percentage}`,
        level: resolveThresholdLevel(threshold),
        message: `${provider} budget reached ${percentage}%`,
        lines: [
          `Spent: $${currentSpendUsd.toFixed(3)} / $${dailyLimitUsd.toFixed(3)}`,
          `Remaining: $${Math.max(dailyLimitUsd - currentSpendUsd, 0).toFixed(3)}`,
          ...(topJob
            ? [`Top job: ${topJob.jobName} ($${topJob.costUsd.toFixed(3)})`]
            : []),
        ],
        dedupKey: `budget:${provider}:${dateKey}:${percentage}`,
        dedupTtlSeconds: 86_400,
        context: {
          provider,
          currentSpendUsd,
          dailyLimitUsd,
          threshold: percentage,
        },
      });
    }
  }
}

const resolveBudgetRatio = (currentSpendUsd: number, dailyLimitUsd: number): number => {
  if (dailyLimitUsd <= 0) {
    return 1;
  }

  return currentSpendUsd / dailyLimitUsd;
};

const buildDateKey = (date: Date): string =>
  [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');

const resolveThresholdLevel = (threshold: number): NotificationLevel => {
  if (threshold >= 1) {
    return NotificationLevel.ERROR;
  }

  if (threshold >= 0.8) {
    return NotificationLevel.WARNING;
  }

  return NotificationLevel.INFO;
};
