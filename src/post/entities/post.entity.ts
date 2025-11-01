import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class Post {
  @Field(() => ID)
  _id: string;

  @Field()
  content: string;

  @Field()
  likeCount: number;

  @Field()
  dislikeCount: number;

  @Field()
  userHasLiked: boolean;

  @Field()
  userHasDisliked: boolean;
}
