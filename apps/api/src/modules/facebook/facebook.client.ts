import { Injectable, NotImplementedException } from '@nestjs/common';
import type { IFacebookClient, PostInsightsResult } from '@facebook-automation/shared';

@Injectable()
export class FacebookClient implements IFacebookClient {
  async publishPost(
    text: string,
    imageUrl?: string,
  ): Promise<{ fbPostId: string }> {
    void text;
    void imageUrl;
    throw new NotImplementedException(
      'FacebookClient.publishPost is not implemented yet.',
    );
  }

  async hideComment(fbCommentId: string): Promise<void> {
    void fbCommentId;
    throw new NotImplementedException(
      'FacebookClient.hideComment is not implemented yet.',
    );
  }

  async replyToComment(
    fbCommentId: string,
    text: string,
  ): Promise<{ fbReplyId: string }> {
    void fbCommentId;
    void text;
    throw new NotImplementedException(
      'FacebookClient.replyToComment is not implemented yet.',
    );
  }

  async getInsights(fbPostId: string): Promise<PostInsightsResult> {
    void fbPostId;
    throw new NotImplementedException(
      'FacebookClient.getInsights is not implemented yet.',
    );
  }
}
