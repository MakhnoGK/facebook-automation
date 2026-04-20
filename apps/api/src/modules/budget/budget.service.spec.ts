import type { ConfigService } from '@nestjs/config';
import { NotificationLevel } from '@facebook-automation/shared';
import type { BudgetConfig } from '../../config/budget.config';
import type { MetricsService } from '../metrics/metrics.service';
import type { NotificationsService } from '../notifications/notifications.service';
import type { BudgetRepository } from './budget.repository';
import { BudgetService } from './budget.service';
import { BudgetExhaustedError } from './errors/budget-exhausted.error';

type BudgetRepositoryMock = {
  getDailySpend: jest.Mock<Promise<number>, [string]>;
  createRecord: jest.Mock<Promise<void>, [unknown]>;
  getTopJobSpend: jest.Mock<Promise<{ jobName: string; costUsd: number } | null>, [string]>;
};

type NotificationsServiceMock = {
  notify: jest.Mock<Promise<void>, [unknown]>;
};

type MetricsServiceMock = {
  updateBudgetUtilization: jest.Mock<void, [string, number]>;
  recordBudgetUsage: jest.Mock<void, [unknown]>;
};

type BudgetConfigServiceMock = {
  get: jest.Mock<BudgetConfig, [string, { infer: true }]>;
};

const buildConfigService = (): BudgetConfigServiceMock => ({
  get: jest.fn((_key: string, _options: { infer: true }) => ({
    anthropicDailyBudgetUsd: 10,
    openaiDailyBudgetUsd: 2,
  })),
});

describe('BudgetService', () => {
  let budgetRepository: BudgetRepositoryMock;
  let notificationsService: NotificationsServiceMock;
  let metricsService: MetricsServiceMock;
  let configService: BudgetConfigServiceMock;
  let service: BudgetService;

  beforeEach(() => {
    budgetRepository = {
      getDailySpend: jest.fn(),
      createRecord: jest.fn(),
      getTopJobSpend: jest.fn(),
    };
    notificationsService = {
      notify: jest.fn(),
    };
    metricsService = {
      updateBudgetUtilization: jest.fn(),
      recordBudgetUsage: jest.fn(),
    };
    configService = buildConfigService();

    service = new BudgetService(
      budgetRepository as unknown as BudgetRepository,
      notificationsService as unknown as NotificationsService,
      metricsService as unknown as MetricsService,
      configService as unknown as ConfigService<{ budget: BudgetConfig }, true>,
    );
  });

  it('blocks calls when the provider daily budget is exhausted', async () => {
    budgetRepository.getDailySpend.mockResolvedValueOnce(10.05);

    await expect(service.ensureWithinBudget('anthropic')).rejects.toBeInstanceOf(
      BudgetExhaustedError,
    );
    expect(metricsService.updateBudgetUtilization).toHaveBeenCalledWith(
      'anthropic',
      1.0050000000000001,
    );
  });

  it('records usage and emits threshold notifications', async () => {
    budgetRepository.createRecord.mockResolvedValueOnce();
    budgetRepository.getDailySpend.mockResolvedValueOnce(8.2);
    budgetRepository.getTopJobSpend.mockResolvedValueOnce({
      jobName: 'content-generator',
      costUsd: 6,
    });

    await service.recordUsage(
      {
        provider: 'anthropic',
        operation: 'review_topics',
        jobName: 'topic-reviewer',
        jobRunId: 'job-run-1',
        model: 'claude-sonnet-4-5',
      },
      {
        costUsd: 0.14,
        tokensInput: 1200,
        tokensOutput: 400,
        webSearchCount: 2,
      },
    );

    expect(budgetRepository.createRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'anthropic',
        costUsd: 0.14,
        jobName: 'topic-reviewer',
        jobRunId: 'job-run-1',
      }),
    );
    expect(metricsService.recordBudgetUsage).toHaveBeenCalled();
    expect(notificationsService.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'budget.threshold_50',
        level: NotificationLevel.INFO,
      }),
    );
    expect(notificationsService.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'budget.threshold_80',
        level: NotificationLevel.WARNING,
      }),
    );
  });
});
