import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema()
export class User {
  @Prop({ required: true, unique: true, index: true })
  _id: string;

  @Prop()
  username: string;
}

export const UserSchema = SchemaFactory.createForClass(User).set('_id', false);
