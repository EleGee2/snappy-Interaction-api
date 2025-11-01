import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PostUpdatePayload {
  @Field(() => ID)
  _id: string;

  @Field()
  likeCount: number;

  @Field()
  dislikeCount: number;
}
