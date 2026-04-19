import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import type { QueueConfig } from '../../config/queue.config';
import { createRedisConnection } from './redis-client.factory';
import { REDIS_CONNECTION_TOKEN } from './queue.constants';
import { QueueRegistryService } from './queue-registry.service';

@Global()
@Module({
  imports: [
    ConfigModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (
        configService: ConfigService<{ queue: QueueConfig }, true>,
      ) => {
        const queueConfig = configService.get('queue', { infer: true });

        return {
          connection: {
            url: queueConfig.redisUrl,
            ...(queueConfig.redisPassword.trim() !== ''
              ? { password: queueConfig.redisPassword }
              : {}),
          },
        };
      },
    }),
  ],
  providers: [
    {
      provide: REDIS_CONNECTION_TOKEN,
      inject: [ConfigService],
      useFactory: (
        configService: ConfigService<{ queue: QueueConfig }, true>,
      ) => {
        const queueConfig = configService.get('queue', { infer: true });

        return createRedisConnection(queueConfig);
      },
    },
    QueueRegistryService,
  ],
  exports: [REDIS_CONNECTION_TOKEN, QueueRegistryService, BullModule],
})
export class QueueModule {}
