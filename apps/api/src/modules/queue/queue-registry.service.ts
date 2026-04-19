import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import type IORedis from 'ioredis';
import { REDIS_CONNECTION_TOKEN } from './queue.constants';

@Injectable()
export class QueueRegistryService implements OnModuleDestroy {
  private readonly queues = new Map<string, Queue>();

  constructor(
    @Inject(REDIS_CONNECTION_TOKEN)
    private readonly redisConnection: IORedis,
  ) {}

  getQueue(name: string): Queue {
    const existing = this.queues.get(name);

    if (existing) {
      return existing;
    }

    const queue = new Queue(name, {
      connection: this.redisConnection,
    });

    this.queues.set(name, queue);

    return queue;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(
      [...this.queues.values()].map(async (queue) => queue.close()),
    );
  }
}
