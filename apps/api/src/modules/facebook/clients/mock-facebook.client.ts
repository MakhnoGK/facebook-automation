import { Logger } from '@nestjs/common';
import type { IFacebookClient, PostInsightsResult } from '@facebook-automation/shared';

export class MockFacebookClient implements IFacebookClient {
  private readonly logger = new Logger(MockFacebookClient.name);

  async publishPost(
    text: string,
    imageBuffer?: Buffer,
    imageMimeType?: string,
  ): Promise<{ fbPostId: string }> {
    this.logger.log(
      `Mock publish: text length=${text.length}, hasImage=${Boolean(imageBuffer)}, mimeType=${imageMimeType ?? 'none'}`,
    );

    await new Promise((resolve) => setTimeout(resolve, 500));

    const mockId = `mock_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

    this.logger.log(`[MOCK] Published with id: ${mockId}`);

    return { fbPostId: mockId };
  }

  async hideComment(fbCommentId: string): Promise<void> {
    this.logger.log(`[MOCK] Hiding comment: ${fbCommentId}`);
  }

  async replyToComment(
    fbCommentId: string,
    text: string,
  ): Promise<{ fbReplyId: string }> {
    const mockId = `mock_reply_${Date.now()}`;

    this.logger.log(`[MOCK] Reply to ${fbCommentId}: "${text}"`);

    return { fbReplyId: mockId };
  }

  async getInsights(_fbPostId: string): Promise<PostInsightsResult> {
    const reach = this.randomInt(150, 500);
    const impressions = this.randomInt(Math.max(reach, 200), 800);
    const reactionsLike = this.randomInt(3, 20);
    const reactionsLove = this.randomInt(1, 5);
    const reactionsWow = this.randomInt(0, 3);
    const additionalReactions = this.randomInt(0, 4);
    const reactions =
      reactionsLike + reactionsLove + reactionsWow + additionalReactions;
    const comments = this.randomInt(0, 5);
    const shares = this.randomInt(0, 3);

    return {
      reach,
      impressions,
      reactions,
      reactionsLike,
      reactionsLove,
      reactionsWow,
      comments,
      shares,
      engagementRate: Number(
        ((reactions + comments + shares) / reach).toFixed(4),
      ),
    };
  }

  private randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}
