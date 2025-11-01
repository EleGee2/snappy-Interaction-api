import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Model, Connection } from 'mongoose';
import { PubSubEngine } from 'graphql-subscriptions';
import { CreatePostDto } from './dto/create-post.dto';
import { PostUpdatePayload } from './dto/post-update.payload';
import { PUB_SUB } from '@config/pubsub.config';
import { Post, PostDocument } from '@src/schemas/post.schema';
import { Post as PostEntity } from './entities/post.entity';
import {
  Interaction,
  InteractionDocument,
  InteractionState,
} from '@src/schemas/interaction.schema';

@Injectable()
export class PostService {
  constructor(
    @InjectModel(Post.name) private postModel: Model<PostDocument>,
    @InjectModel(Interaction.name)
    private interactionModel: Model<InteractionDocument>,
    @InjectConnection() private readonly connection: Connection,
    @Inject(PUB_SUB) private readonly pubSub: PubSubEngine,
  ) {}

  /**
   * Fetches a single post and checks the requesting user's interaction state.
   * Fulfills the 'post' query requirement .
   */
  async findOne(postId: string, userId: string): Promise<PostEntity> {
    const post = await this.postModel.findById(postId).lean();
    if (!post) {
      throw new NotFoundException(`Post with ID "${postId}" not found.`);
    }

    const interaction = await this.interactionModel
      .findOne({ postId, userId })
      .lean();

    return {
      ...post,
      _id: post._id.toString(),
      userHasLiked: interaction?.state === InteractionState.LIKE,
      userHasDisliked: interaction?.state === InteractionState.DISLIKE,
    };
  }

  /**
   * Creates a new post (helper method).
   */
  async create(createPostInput: CreatePostDto): Promise<PostEntity> {
    const newPost = await new this.postModel(createPostInput).save();
    return {
      ...newPost.toObject(),
      _id: newPost._id.toString(),
      userHasLiked: false,
      userHasDisliked: false,
    };
  }

  /**
   * Public method to 'like' a post. Delegates to toggleInteraction.
   */
  async likePost(postId: string, userId: string): Promise<PostEntity> {
    return this.toggleInteraction(postId, userId, InteractionState.LIKE);
  }

  /**
   * Public method to 'dislike' a post. Delegates to toggleInteraction.
   */
  async dislikePost(postId: string, userId: string): Promise<PostEntity> {
    return this.toggleInteraction(postId, userId, InteractionState.DISLIKE);
  }

  /**
   * Core logic for handling likes/dislikes atomically .
   * This method handles:
   * 1. Liking a post (none -> like)
   * 2. Unliking a post (like -> none)
   * 3. Changing vote (dislike -> like)
   */
  private async toggleInteraction(
    postId: string,
    userId: string,
    targetState: InteractionState,
  ): Promise<PostEntity> {
    let updatedPost: PostDocument | null = null;
    const session = await this.connection.startSession();

    try {
      await session.withTransaction(async () => {
        const currentInteraction = await this.interactionModel
          .findOne({ postId, userId })
          .session(session);

        const deltas = { likeCount: 0, dislikeCount: 0 };
        let finalState: InteractionState;

        const currentState = currentInteraction?.state || InteractionState.NONE;

        const targetKey =
          targetState === InteractionState.LIKE ? 'likeCount' : 'dislikeCount';
        const currentKey =
          currentState === InteractionState.LIKE ? 'likeCount' : 'dislikeCount';

        if (currentState === targetState) {
          finalState = InteractionState.NONE;
          deltas[targetKey] = -1;
        } else {
          finalState = targetState;
          deltas[targetKey] = 1;

          if (currentState !== InteractionState.NONE) {
            deltas[currentKey] = -1;
          }
        }

        await this.interactionModel.updateOne(
          { postId, userId },
          { $set: { state: finalState } },
          { upsert: true, session },
        );

        updatedPost = await this.postModel.findByIdAndUpdate(
          postId,
          { $inc: deltas },
          { new: true, session },
        );

        if (!updatedPost) {
          throw new NotFoundException(`Post with ID "${postId}" not found.`);
        }
      });
    } finally {
      session.endSession();
    }

    if (!updatedPost) {
      throw new NotFoundException(
        `Post with ID "${postId}" not found after transaction.`,
      );
    }

    const finalPost: PostDocument = updatedPost;
    const payload: PostUpdatePayload = {
      _id: finalPost._id.toString(),
      likeCount: finalPost.likeCount,
      dislikeCount: finalPost.dislikeCount,
    };
    const topic = `POST_UPDATE_${postId}`;
    await this.pubSub.publish(topic, payload);

    return this.findOne(postId, userId);
  }
}
