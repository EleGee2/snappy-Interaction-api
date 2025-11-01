import { ConfigModuleOptions } from '@nestjs/config';
import Joi from 'joi';
import { REDIS_URL_RE } from './bull.config';

export enum AppEnv {
  Local = 'local',
  Staging = 'staging',
  PreProduction = 'pre-production',
  Production = 'production',
}

export interface EnvConfig {
  port: number;
  nodeEnv: string;
  appEnv: AppEnv;
  logging: {
    level: string;
    requestLoggerEnabled: boolean;
  };
  database: {
    url: string;
  };
  pubsub: {
    redis: { url: string };
  };
}

const config = (): EnvConfig => ({
  port: +process.env.PORT!,
  nodeEnv: process.env.NODE_ENV!,
  appEnv: process.env.APP_ENV! as AppEnv,
  logging: {
    level: process.env.LOGGING_LEVEL!,
    requestLoggerEnabled: Boolean(+process.env.LOGGING_REQUEST_LOGGER_ENABLED!),
  },
  database: {
    url: process.env.DATABASE_URL!,
  },
  pubsub: {
    redis: { url: process.env.REDIS_URL! },
  },
});

const configSchema = Joi.object({
  PORT: Joi.string().default('3000'),
  NODE_ENV: Joi.string().default('development'),
  APP_ENV: Joi.string()
    .valid(...Object.values(AppEnv))
    .required(),
  LOGGING_LEVEL: Joi.string().default('info'),
  LOGGING_REQUEST_LOGGER_ENABLED: Joi.string().allow('0', '1').default('1'),
  DATABASE_URL: Joi.string().required(),
  REDIS_URL: Joi.string()
    .regex(REDIS_URL_RE)
    .default('redis://localhost:6379/0'),
});

export const configModuleOpts: ConfigModuleOptions = {
  cache: true,
  isGlobal: true,
  load: [config],
  validationSchema: configSchema,
};
