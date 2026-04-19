import { registerAs } from '@nestjs/config';

export interface MetricsConfig {
  enabled: boolean;
  port: number;
}

export const metricsConfig = registerAs(
  'metrics',
  (): MetricsConfig => ({
    enabled: parseBoolean(process.env['METRICS_ENABLED'], true),
    port: parseInteger(process.env['METRICS_PORT'], 9090),
  }),
);

const parseBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }

  return value === 'true';
};

const parseInteger = (value: string | undefined, fallback: number): number => {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);

  return Number.isNaN(parsed) ? fallback : parsed;
};
