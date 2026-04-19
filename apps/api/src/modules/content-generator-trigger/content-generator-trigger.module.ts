import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ContentGeneratorConfig } from '../../config/content-generator.config';
import { CONTENT_GENERATOR_CLIENT_TOKEN } from './interfaces/content-generator-client.tokens';
import { HttpContentGeneratorClient } from './providers/http-content-generator-client.provider';
import { MockContentGeneratorClient } from './providers/mock-content-generator-client.provider';

@Module({
  providers: [
    HttpContentGeneratorClient,
    MockContentGeneratorClient,
    {
      provide: CONTENT_GENERATOR_CLIENT_TOKEN,
      inject: [
        ConfigService,
        HttpContentGeneratorClient,
        MockContentGeneratorClient,
      ],
      useFactory: (
        configService: ConfigService<
          { contentGenerator: ContentGeneratorConfig },
          true
        >,
        httpClient: HttpContentGeneratorClient,
        mockClient: MockContentGeneratorClient,
      ) => {
        const config = configService.get('contentGenerator', { infer: true });

        return config.mockMode ? mockClient : httpClient;
      },
    },
  ],
  exports: [CONTENT_GENERATOR_CLIENT_TOKEN],
})
export class ContentGeneratorTriggerModule {}
