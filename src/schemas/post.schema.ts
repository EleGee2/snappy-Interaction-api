import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PostDocument = HydratedDocument<Post>;

@Schema({ timestamps: true })
export class Post {
  @Prop()
  content: string;

  @Prop({ default: 0, index: true })
  likeCount: number; // Stores the total like count

  @Prop({ default: 0, index: true })
  dislikeCount: number; // Stores the total dislike count
}

export const PostSchema = SchemaFactory.createForClass(Post);
