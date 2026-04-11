import type { Buffer } from 'node:buffer';
import type { PostInsightsResult } from '../types';

export interface IFacebookClient {
  publishPost(
    text: string,
    imageBuffer?: Buffer,
    imageMimeType?: string,
  ): Promise<{ fbPostId: string }>;
  hideComment(fbCommentId: string): Promise<void>;
  replyToComment(
    fbCommentId: string,
    text: string,
  ): Promise<{ fbReplyId: string }>;
  getInsights(fbPostId: string): Promise<PostInsightsResult>;
}
