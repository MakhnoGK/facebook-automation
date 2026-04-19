import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OpenAiConfig } from '../../../../config/openai.config';

interface OpenAiImageResponse {
  data?: Array<{
    b64_json?: string;
  }>;
  error?: {
    message?: string;
  };
}

export interface GeneratedImageResult {
  base64Data: string;
  mimeType: 'image/png';
  costUsd: number;
  model: string;
}

@Injectable()
export class OpenAiImageGenerationService {
  constructor(
    private readonly configService: ConfigService<{ openai: OpenAiConfig }, true>,
  ) {}

  async generateImage(prompt: string): Promise<GeneratedImageResult> {
    const config = this.configService.get('openai', { infer: true });

    if (config.apiKey.trim() === '') {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.imageModel,
        prompt,
        size: '1024x1024',
        quality: 'medium',
        output_format: 'png',
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as OpenAiImageResponse;

    if (!response.ok) {
      throw new Error(
        payload.error?.message?.trim() ||
          `OpenAI image generation failed with HTTP ${response.status}`,
      );
    }

    const base64Data = payload.data?.[0]?.b64_json?.trim() ?? '';

    if (base64Data === '') {
      throw new Error('OpenAI image generation returned an empty image payload');
    }

    return {
      base64Data,
      mimeType: 'image/png',
      costUsd: config.imageGenerationCostUsd,
      model: config.imageModel,
    };
  }
}
