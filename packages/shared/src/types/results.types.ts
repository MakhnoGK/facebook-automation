import type { CommentCategory, NotificationLevel } from '../enums';

export interface PostGenerationResult {
  postText: string;
  imagePrompt: string;
}

export interface ScorerResult {
  score: number;
  recommendation: string;
  dimensions: Record<string, number>;
  reasoning: string;
  improvement: string;
  suggestedForGroups: boolean;
}

export interface CommentClassificationResult {
  category: CommentCategory;
  confidence: number;
  reason: string;
}

export interface PostInsightsResult {
  reach: number;
  impressions: number;
  reactions: number;
  reactionsLike: number;
  reactionsLove: number;
  reactionsWow: number;
  comments: number;
  shares: number;
  engagementRate: number;
}

export interface RawArticle {
  sourceUrl: string;
  sourceTitle: string;
  sourceName: 'arxiv' | 'devto' | 'nasa_apod' | 'reddit';
  rawContent: string;
  publishedAt: Date;
}

export type NotificationContext = Record<string, unknown>;

export interface NotificationPayload {
  level: NotificationLevel;
  message: string;
  context?: NotificationContext;
}
