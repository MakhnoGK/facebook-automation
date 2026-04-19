import IORedis from 'ioredis';
import type { QueueConfig } from '../../config/queue.config';

export const createRedisConnection = (config: QueueConfig): IORedis => {
  const connection = new IORedis(config.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
  });

  if (config.redisPassword.trim() !== '' && !connection.options.password) {
    connection.options.password = config.redisPassword;
  }

  return connection;
};
