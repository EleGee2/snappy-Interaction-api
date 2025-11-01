import * as mongoose from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Post } from './post.schema';

export type InteractionDocument = HydratedDocument<Interaction>;

export enum InteractionState {
  LIKE = 'like',
  DISLIKE = 'dislike',
  NONE = 'none',
}

@Schema({ timestamps: true })
export class Interaction {
  @Prop({ required: true, index: true })
  userId: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true,
    index: true,
  })
  postId: Post;

  @Prop({
    type: String,
    enum: InteractionState,
    default: InteractionState.NONE,
    required: true,
  })
  state: InteractionState;
}

export const InteractionSchema = SchemaFactory.createForClass(Interaction);

// This compound unique index is critical.
// It ensures one user can only have ONE interaction document per post.
InteractionSchema.index({ userId: 1, postId: 1 }, { unique: true });
