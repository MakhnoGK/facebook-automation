import type {
  CommentClassificationResult,
  PostGenerationResult,
  ScorerResult,
} from '../types';

export interface IAiProvider {
  rewritePost(
    rawContent: string,
    sourceTitle: string,
  ): Promise<PostGenerationResult>;
  scorePost(postText: string, topic: string): Promise<ScorerResult>;
  classifyComment(content: string): Promise<CommentClassificationResult>;
  generateImagePrompt(postText: string): Promise<string>;
}
