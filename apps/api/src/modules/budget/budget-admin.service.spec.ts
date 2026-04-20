import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { BudgetAdminService } from './budget-admin.service';
import type { BudgetRepository } from './budget.repository';

describe('BudgetAdminService', () => {
  const buildConfigService = (): ConfigService =>
    ({
      get: jest.fn().mockReturnValue({
        anthropicDailyBudgetUsd: 10,
        openaiDailyBudgetUsd: 2,
      }),
    }) as unknown as ConfigService;

  it('returns provider summaries with correct utilization and fills zero defaults for missing providers', async () => {
    const repository: Pick<BudgetRepository, 'getDailySummaries'> = {
      getDailySummaries: jest.fn().mockResolvedValue([
        {
          provider: 'anthropic',
          totalCostUsd: 0.5,
          recordCount: 4,
          topJobName: 'content-generator',
          topJobCostUsd: 0.3,
        },
      ]),
    };

    const service = new BudgetAdminService(
      repository as BudgetRepository,
      buildConfigService() as never,
    );

    const summary = await service.getSummary(new Date('2026-04-20T12:00:00Z'));

    expect(summary.providers).toHaveLength(2);
    const anthropic = summary.providers.find(
      (provider) => provider.provider === 'anthropic',
    );
    const openai = summary.providers.find(
      (provider) => provider.provider === 'openai',
    );

    expect(anthropic?.utilization).toBeCloseTo(0.05);
    expect(anthropic?.topJobName).toBe('content-generator');
    expect(openai?.spentUsd).toBe(0);
    expect(summary.totalSpentUsd).toBeCloseTo(0.5);
    expect(summary.totalLimitUsd).toBe(12);
  });

  it('clamps timeseries window to valid range', async () => {
    const repository: Pick<BudgetRepository, 'getTimeseries'> = {
      getTimeseries: jest.fn().mockResolvedValue([
        { date: '2026-04-19', provider: 'anthropic', costUsd: 0.1 },
      ]),
    };

    const service = new BudgetAdminService(
      repository as BudgetRepository,
      buildConfigService() as never,
    );

    const result = await service.getTimeseries(0);

    expect(result.days).toBe(1);
    expect(repository.getTimeseries).toHaveBeenCalledWith(1);
    expect(result.points).toHaveLength(1);
  });
});
