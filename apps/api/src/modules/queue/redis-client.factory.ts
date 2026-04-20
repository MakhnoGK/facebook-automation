import IORedis from 'ioredis';
import type { QueueConfig } from '../../config/queue.config';

export const createRedisConnection = (config: QueueConfig): IORedis => {
  const connection = new IORedis(config.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
    connectTimeout: 10_000,
    retryStrategy(times: number) {
      if (times > 5) {
        return null; // stop retrying after 5 attempts
      }
      return Math.min(times * 500, 3_000);
    },
  });

  if (config.redisPassword.trim() !== '' && !connection.options.password) {
    connection.options.password = config.redisPassword;
  }

  return connection;
};
