import { Injectable, NotImplementedException } from '@nestjs/common';
import type {
  CommentClassificationResult,
  IAiProvider,
  PostGenerationResult,
  ScorerResult,
} from '@facebook-automation/shared';

@Injectable()
export class AnthropicProvider implements IAiProvider {
  async rewritePost(
    rawContent: string,
    sourceTitle: string,
  ): Promise<PostGenerationResult> {
    void rawContent;
    void sourceTitle;
    throw new NotImplementedException(
      'AnthropicProvider.rewritePost is not implemented yet.',
    );
  }

  async scorePost(postText: string, topic: string): Promise<ScorerResult> {
    void postText;
    void topic;
    throw new NotImplementedException(
      'AnthropicProvider.scorePost is not implemented yet.',
    );
  }

  async classifyComment(
    content: string,
  ): Promise<CommentClassificationResult> {
    void content;
    throw new NotImplementedException(
      'AnthropicProvider.classifyComment is not implemented yet.',
    );
  }

  async generateImagePrompt(postText: string): Promise<string> {
    void postText;
    throw new NotImplementedException(
      'AnthropicProvider.generateImagePrompt is not implemented yet.',
    );
  }
}
