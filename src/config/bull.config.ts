import { SharedBullAsyncConfiguration } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { QueueOptions } from 'bullmq';
import { EnvConfig } from './env.config';

export const REDIS_URL_RE = /rediss?:\/\/(?:(.*?):(.*?)@)?([^:]+):(\d+)\/(\d+)/;

const extractConfigFromURL = (url: string) => {
  const matches = url.match(REDIS_URL_RE)!;
  const [, username = '', password = '', host, port, db = '0'] = matches;

  return { username, password, host, port: +port, db: +db };
};

const getOpts = (c: ConfigService<EnvConfig>): QueueOptions => {
  const config = c.get('pubsub', { infer: true })!;
  const redisDbConfig = extractConfigFromURL(config.redis.url);

  return {
    connection: { ...redisDbConfig },
    prefix: 'interaction-queue',
    defaultJobOptions: { removeOnComplete: true },
  };
};

export const bullConfigOpts: SharedBullAsyncConfiguration = {
  inject: [ConfigService],
  useFactory: (c: ConfigService<EnvConfig>) => getOpts(c),
};
