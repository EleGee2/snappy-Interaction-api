import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { configModuleOpts } from '@config/env.config';
import { loggerModuleOpts } from '@config/logger.config';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { MongooseModule } from '@nestjs/mongoose';
import { MoongooseConfigOpts } from '@config/mongoose.config';
import { bullConfigOpts } from '@config/bull.config';
import { BullModule } from '@nestjs/bullmq';
import { AuthModule } from './auth/auth.module';
import { PostModule } from './post/post.module';
import { PubsubModule } from './pubsub/pubsub.module';
import { graphQlModuleOpts } from '@config/graphql.config';
import { GraphQLModule } from '@nestjs/graphql';

@Module({
  imports: [
    ConfigModule.forRoot(configModuleOpts),
    LoggerModule.forRootAsync(loggerModuleOpts),
    MongooseModule.forRootAsync(MoongooseConfigOpts),
    BullModule.forRootAsync(bullConfigOpts),
    GraphQLModule.forRoot(graphQlModuleOpts),
    AuthModule,
    PostModule,
    PubsubModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
