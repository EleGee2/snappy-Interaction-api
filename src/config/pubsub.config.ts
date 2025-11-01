import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisPubSub } from 'graphql-redis-subscriptions';
import Redis from 'ioredis';
import { EnvConfig } from './env.config';

export const PUB_SUB = 'PUB_SUB';

export const PubSubProvider: Provider = {
  provide: PUB_SUB,
  inject: [ConfigService],
  useFactory: (c: ConfigService<EnvConfig>): RedisPubSub => {
    const redisConfig = c.get('pubsub', { infer: true });

    const redisUrl = String(redisConfig?.redis.url);

    return new RedisPubSub({
      publisher: new Redis(redisUrl),
      subscriber: new Redis(redisUrl),
    });
  },
};
