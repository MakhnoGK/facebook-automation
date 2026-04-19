import { forwardRef, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ContentGeneratorConfig } from '../../config/content-generator.config';
import { JobsModule } from '../jobs/jobs.module';
import { CONTENT_GENERATOR_CLIENT_TOKEN } from './interfaces/content-generator-client.tokens';
import { JobContentGeneratorClient } from './providers/job-content-generator-client.provider';
import { HttpContentGeneratorClient } from './providers/http-content-generator-client.provider';
import { MockContentGeneratorClient } from './providers/mock-content-generator-client.provider';

@Module({
  imports: [forwardRef(() => JobsModule)],
  providers: [
    JobContentGeneratorClient,
    HttpContentGeneratorClient,
    MockContentGeneratorClient,
    {
      provide: CONTENT_GENERATOR_CLIENT_TOKEN,
      inject: [ConfigService, JobContentGeneratorClient, MockContentGeneratorClient],
      useFactory: (
        configService: ConfigService<
          { contentGenerator: ContentGeneratorConfig },
          true
        >,
        jobClient: JobContentGeneratorClient,
        mockClient: MockContentGeneratorClient,
      ) => {
        const config = configService.get('contentGenerator', { infer: true });

        return config.mockMode ? mockClient : jobClient;
      },
    },
  ],
  exports: [CONTENT_GENERATOR_CLIENT_TOKEN],
})
export class ContentGeneratorTriggerModule {}
