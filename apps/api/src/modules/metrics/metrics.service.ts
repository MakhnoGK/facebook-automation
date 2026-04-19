import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Counter,
  Gauge,
  Registry,
} from 'prom-client';
import type { MetricsConfig } from '../../config/metrics.config';

@Injectable()
export class MetricsService {
  private readonly registry = new Registry();
  private readonly spendCounter = new Counter({
    name: 'ai_spend_usd_total',
    help: 'Total AI spend in USD',
    labelNames: ['provider', 'job'] as const,
    registers: [this.registry],
  });
  private readonly tokensCounter = new Counter({
    name: 'ai_tokens_total',
    help: 'Total AI tokens by provider and direction',
    labelNames: ['provider', 'type'] as const,
    registers: [this.registry],
  });
  private readonly webSearchCounter = new Counter({
    name: 'ai_web_searches_total',
    help: 'Total web searches triggered by AI providers',
    labelNames: ['provider'] as const,
    registers: [this.registry],
  });
  private readonly utilizationGauge = new Gauge({
    name: 'ai_budget_utilization_ratio',
    help: 'Daily AI budget utilization ratio from 0 to 1',
    labelNames: ['provider'] as const,
    registers: [this.registry],
  });

  constructor(
    private readonly configService: ConfigService<{ metrics: MetricsConfig }, true>,
  ) {}

  get contentType(): string {
    return this.registry.contentType;
  }

  isEnabled(): boolean {
    return this.configService.get('metrics', { infer: true }).enabled;
  }

  recordBudgetUsage(input: {
    provider: string;
    jobName?: string;
    costUsd: number;
    tokensInput?: number;
    tokensOutput?: number;
    webSearchCount?: number;
  }): void {
    this.spendCounter.inc(
      {
        provider: input.provider,
        job: input.jobName ?? 'unknown',
      },
      input.costUsd,
    );

    if (typeof input.tokensInput === 'number' && input.tokensInput > 0) {
      this.tokensCounter.inc(
        {
          provider: input.provider,
          type: 'input',
        },
        input.tokensInput,
      );
    }

    if (typeof input.tokensOutput === 'number' && input.tokensOutput > 0) {
      this.tokensCounter.inc(
        {
          provider: input.provider,
          type: 'output',
        },
        input.tokensOutput,
      );
    }

    if (typeof input.webSearchCount === 'number' && input.webSearchCount > 0) {
      this.webSearchCounter.inc(
        {
          provider: input.provider,
        },
        input.webSearchCount,
      );
    }
  }

  updateBudgetUtilization(provider: string, ratio: number): void {
    this.utilizationGauge.set(
      {
        provider,
      },
      clampRatio(ratio),
    );
  }

  async render(): Promise<string> {
    if (!this.isEnabled()) {
      return '# metrics disabled\n';
    }

    return this.registry.metrics();
  }
}

const clampRatio = (value: number): number => {
  if (value < 0) {
    return 0;
  }

  if (value > 1) {
    return 1;
  }

  return value;
};
