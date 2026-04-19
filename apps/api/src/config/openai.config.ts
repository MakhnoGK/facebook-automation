import { registerAs } from '@nestjs/config';

export interface OpenAiConfig {
  apiKey: string;
  imageModel: string;
  imageGenerationCostUsd: number;
}

export const openAiConfig = registerAs(
  'openai',
  (): OpenAiConfig => ({
    apiKey: process.env['OPENAI_API_KEY'] ?? '',
    imageModel: process.env['OPENAI_IMAGE_MODEL'] ?? 'gpt-image-1',
    imageGenerationCostUsd: parseNumber(
      process.env['OPENAI_IMAGE_GENERATION_COST_USD'],
      0.034,
    ),
  }),
);

const parseNumber = (value: string | undefined, fallback: number): number => {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }

  const parsed = Number.parseFloat(value);

  return Number.isNaN(parsed) ? fallback : parsed;
};
