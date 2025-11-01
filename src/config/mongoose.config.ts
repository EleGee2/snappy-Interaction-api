import { ConfigService } from '@nestjs/config';
import { EnvConfig } from './env.config';
import {
  MongooseModuleAsyncOptions,
  MongooseModuleOptions,
} from '@nestjs/mongoose';

const getOpts = (c: ConfigService<EnvConfig>): MongooseModuleOptions => {
  const db = c.get('database', { infer: true })!;

  const opts: MongooseModuleOptions = {
    uri: db.url,
  };

  return opts;
};

export const MoongooseConfigOpts: MongooseModuleAsyncOptions = {
  inject: [ConfigService],
  useFactory: (c: ConfigService<EnvConfig>) => getOpts(c),
};
