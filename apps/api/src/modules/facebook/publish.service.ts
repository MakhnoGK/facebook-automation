import { Inject, Injectable, Logger } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { PostsService } from '../posts/posts.service';
import {
  FacebookPostStatus,
} from '../posts/entities/post.entity';
import { InvalidPostStatusException } from '../posts/exceptions/invalid-post-status.exception';
import {
  FACEBOOK_CLIENT,
  type IFacebookClient,
  NOTIFICATION_CHANNEL_TOKEN,
  NotificationLevel,
  PostStatus,
  type INotificationChannel,
} from '@facebook-automation/shared';
import {
  FacebookApiException,
} from './exceptions/facebook-api.exception';
import {
  FacebookRejectedException,
} from './exceptions/facebook-rejected.exception';

export interface PublishApprovedPostResult {
  status: 'published' | 'fb_rejected' | 'fb_failed';
  fbPostId?: string;
}

@Injectable()
export class PublishService {
  private readonly logger = new Logger(PublishService.name);

  constructor(
    @Inject(FACEBOOK_CLIENT)
    private readonly facebookClient: IFacebookClient,
    @Inject(NOTIFICATION_CHANNEL_TOKEN)
    private readonly notificationChannel: INotificationChannel,
    private readonly postsService: PostsService,
  ) {}

  async publishApprovedPost(
    postId: number,
  ): Promise<PublishApprovedPostResult> {
    const post = await this.postsService.findById(postId);

    if (post.status !== PostStatus.APPROVED) {
      throw new InvalidPostStatusException(
        'Post must be in approved status to publish',
      );
    }

    let imageBuffer: Buffer | undefined;
    let imageMimeType: string | undefined;

    if (post.imageUrl) {
      const image = await this.readImageFromDisk(post.imageUrl);
      imageBuffer = image.buffer;
      imageMimeType = image.mimeType;
    }

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const publishResult = await this.facebookClient.publishPost(
          post.generatedText ?? post.rawContent,
          imageBuffer,
          imageMimeType,
        );

        post.status = PostStatus.PUBLISHED;
        post.fbStatus = FacebookPostStatus.PUBLISHED;
        post.fbPostId = publishResult.fbPostId;
        post.publishedAt = new Date();
        await this.postsService.updatePostAfterPublish(post);

        this.logger.log(
          `Published post ${post.id} to Facebook with id ${publishResult.fbPostId}`,
        );

        return {
          status: 'published',
          fbPostId: publishResult.fbPostId,
        };
      } catch (error: unknown) {
        if (error instanceof FacebookRejectedException) {
          post.status = PostStatus.FB_REJECTED;
          post.fbStatus = FacebookPostStatus.REJECTED;
          post.fbPostId = null;
          post.publishedAt = null;
          await this.postsService.updatePostAfterPublish(post);

          this.logger.error(
            `Facebook rejected post ${post.id}: ${error.message}`,
            error.stack,
          );
          await this.sendNotificationSafely(
            NotificationLevel.WARNING,
            `FB rejected post #${postId}: ${error.message}`,
            { postId },
          );

          return { status: 'fb_rejected' };
        }

        if (error instanceof FacebookApiException) {
          if (attempt < 3) {
            const backoffMs = 2_000 * 2 ** (attempt - 1);
            this.logger.warn(
              `Facebook API failed for post ${post.id} on attempt ${attempt}. Retrying in ${backoffMs}ms.`,
            );
            await this.delay(backoffMs);
            continue;
          }

          post.status = PostStatus.FB_FAILED;
          post.fbStatus = FacebookPostStatus.FAILED;
          post.fbPostId = null;
          post.publishedAt = null;
          await this.postsService.updatePostAfterPublish(post);

          this.logger.error(
            `Facebook API failed for post ${post.id} after 3 retries: ${error.message}`,
            error.stack,
          );
          await this.sendNotificationSafely(
            NotificationLevel.ERROR,
            `FB API failed for post #${postId} after 3 retries`,
            { postId },
          );

          return { status: 'fb_failed' };
        }

        throw error;
      }
    }

    post.status = PostStatus.FB_FAILED;
    post.fbStatus = FacebookPostStatus.FAILED;
    post.fbPostId = null;
    post.publishedAt = null;
    await this.postsService.updatePostAfterPublish(post);

    return { status: 'fb_failed' };
  }

  private async readImageFromDisk(
    imageUrl: string,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const absolutePath = imageUrl.replace(
      /^\/uploads\/images\//,
      '/app/uploads/images/',
    );
    const ext = extname(absolutePath).toLowerCase();

    let mimeType: string;
    switch (ext) {
      case '.jpg':
      case '.jpeg':
        mimeType = 'image/jpeg';
        break;
      case '.png':
        mimeType = 'image/png';
        break;
      case '.webp':
        mimeType = 'image/webp';
        break;
      default:
        throw new Error(`Unsupported image extension: ${ext}`);
    }

    try {
      const buffer = await readFile(absolutePath);
      return { buffer, mimeType };
    } catch (error: unknown) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        throw new Error(`Image file not found: ${absolutePath}`);
      }

      throw error;
    }
  }

  private async sendNotificationSafely(
    level: NotificationLevel,
    message: string,
    context: Record<string, unknown>,
  ): Promise<void> {
    try {
      await this.notificationChannel.send(level, message, context);
    } catch (error: unknown) {
      this.logger.error(
        `Failed to send notification for post ${String(context['postId'])}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private async delay(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }
}
