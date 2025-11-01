import { Inject, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver, Subscription } from '@nestjs/graphql';
import { PubSubEngine } from 'graphql-subscriptions';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreatePostDto } from './dto/create-post.dto';
import { PostUpdatePayload } from './dto/post-update.payload';
import { Post } from './entities/post.entity';
import { PostService } from './post.service';
import { PUB_SUB } from '@config/pubsub.config';

@Resolver(() => Post)
export class PostResolver {
  constructor(
    private readonly postService: PostService,
    @Inject(PUB_SUB) private readonly pubSub: PubSubEngine,
  ) {}

  // ===================================================================
  // QUERY
  // ===================================================================

  @Query(() => Post, { name: 'post' })
  @UseGuards(AuthGuard)
  async findOne(
    @Args('postId') postId: string,
    @CurrentUser() userId: string,
  ): Promise<Post> {
    return this.postService.findOne(postId, userId);
  }

  // ===================================================================
  // MUTATIONS
  // ===================================================================

  // Helper mutation to create test data
  @Mutation(() => Post)
  async createPost(
    @Args('CreatePostDto') createPostInput: CreatePostDto,
  ): Promise<Post> {
    return this.postService.create(createPostInput);
  }

  @Mutation(() => Post, { name: 'likePost' })
  @UseGuards(AuthGuard)
  async likePost(
    @Args('postId') postId: string,
    @CurrentUser() userId: string,
  ): Promise<Post> {
    return this.postService.likePost(postId, userId);
  }

  @Mutation(() => Post, { name: 'dislikePost' })
  @UseGuards(AuthGuard)
  async dislikePost(
    @Args('postId') postId: string,
    @CurrentUser() userId: string,
  ): Promise<Post> {
    return this.postService.dislikePost(postId, userId);
  }

  @Subscription(() => PostUpdatePayload, {
    name: 'onPostUpdate',
    resolve: (payload: PostUpdatePayload) => payload,
  })
  onPostUpdate(@Args('postId') postId: string) {
    const topic = `POST_UPDATE_${postId}`;
    return this.pubSub.asyncIterableIterator(topic);
  }
}
