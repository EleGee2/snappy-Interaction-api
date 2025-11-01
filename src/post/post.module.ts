import { Module } from '@nestjs/common';
import { PostService } from './post.service';
import { PostResolver } from './post.resolver';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Interaction,
  InteractionSchema,
} from '@src/schemas/interaction.schema';
import { Post, PostSchema } from '@src/schemas/post.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Post.name, schema: PostSchema },
      { name: Interaction.name, schema: InteractionSchema },
    ]),
  ],
  providers: [PostService, PostResolver],
})
export class PostModule {}
