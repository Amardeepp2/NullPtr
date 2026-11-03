import RedisPkg from 'ioredis';
import { env } from './env.js';
import { logger } from '../lib/logger.js';

// Resolve ioredis constructor across CJS/ESM interop
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RedisConstructor: any = (RedisPkg as any).default || RedisPkg;

export type RedisClient = InstanceType<typeof RedisConstructor>;

export const redis: RedisClient = new RedisConstructor(env.REDIS_URL, {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
  retryStrategy(times: number) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

redis.on('error', (err: Error) => {
  logger.error({ err }, 'Redis connection error');
});

redis.on('connect', () => {
  logger.info('Redis connected');
});

export function createRedisConnection(): RedisClient {
  return new RedisConstructor(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });
}
