import { registerAs } from '@nestjs/config';

export interface ContentGeneratorConfig {
  webhookUrl: string;
  mockMode: boolean;
  authHeaderName: string;
  internalApiKey: string;
}

export const contentGeneratorConfig = registerAs(
  'contentGenerator',
  (): ContentGeneratorConfig => ({
    webhookUrl: process.env['CONTENT_GENERATOR_WEBHOOK_URL'] ?? '',
    mockMode: process.env['CONTENT_GENERATOR_MOCK_MODE'] === 'true',
    authHeaderName:
      process.env['CONTENT_GENERATOR_AUTH_HEADER'] ?? 'x-internal-api-key',
    internalApiKey: process.env['INTERNAL_API_KEY'] ?? '',
  }),
);
