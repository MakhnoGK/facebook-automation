import { registerAs } from '@nestjs/config';

export interface AnthropicConfig {
  apiKey: string;
  model: string;
}

export const anthropicConfig = registerAs(
  'anthropic',
  (): AnthropicConfig => ({
    apiKey: process.env['ANTHROPIC_API_KEY'] ?? '',
    model: process.env['ANTHROPIC_MODEL'] ?? 'claude-sonnet-4-5',
  }),
);
