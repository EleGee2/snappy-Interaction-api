import { Global, Module } from '@nestjs/common';
import { PUB_SUB, PubSubProvider } from '@config/pubsub.config';

@Global()
@Module({
  providers: [PubSubProvider],
  exports: [PUB_SUB],
})
export class PubsubModule {}
