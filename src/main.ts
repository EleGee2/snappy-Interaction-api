import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { EnvConfig } from '@config/env.config';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from '@common/filters/exception.filter';
import { WsAdapter } from '@nestjs/platform-ws';
import { Logger } from 'nestjs-pino';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  const config = app.get(ConfigService<EnvConfig>);

  app.set('trust proxy', true);
  app.useLogger(app.get(Logger));
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          imgSrc: [
            `'self'`,
            'data:',
            'apollo-server-landing-page.cdn.apollographql.com',
          ],
          scriptSrc: [`'self'`, `https: 'unsafe-inline'`],
          manifestSrc: [
            `'self'`,
            'apollo-server-landing-page.cdn.apollographql.com',
          ],
          frameSrc: [`'self'`, 'sandbox.embed.apollographql.com'],
        },
      },
    }),
  );
  app.enableVersioning();

  app.useGlobalFilters(new GlobalExceptionFilter());

  app.useWebSocketAdapter(new WsAdapter(app));

  const port = config.get('port', { infer: true })!;
  await app.listen(port);

  console.info(`🚀 Application is running on: ${port}`);
}

bootstrap().catch(console.error);
