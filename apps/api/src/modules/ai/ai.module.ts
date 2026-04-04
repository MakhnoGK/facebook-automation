import { Module } from '@nestjs/common';
import { AI_PROVIDER_TOKEN } from '@facebook-automation/shared';
import { AnthropicProvider } from './anthropic.provider';

@Module({
  providers: [
    AnthropicProvider,
    {
      provide: AI_PROVIDER_TOKEN,
      useExisting: AnthropicProvider,
    },
  ],
  exports: [AI_PROVIDER_TOKEN],
})
export class AiModule {}
