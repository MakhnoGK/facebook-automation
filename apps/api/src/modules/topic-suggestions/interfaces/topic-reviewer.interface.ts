import type { TopicSuggestionSource } from '../entities/topic-suggestion.entity';

export interface ITopicReviewer {
  reviewTopics(input: ReviewTopicsInput): Promise<ReviewTopicsResult>;
}

export interface ReviewTopicsInput {
  categorySlug: string;
  categoryNameUk: string;
  categoryDescription?: string;
  promptHints?: string;
  suggestionsCount: number;
  recentTitlesUk: string[];
  lookbackHours: number;
}

export interface ReviewTopicsResult {
  suggestions: ReviewedSuggestion[];
  usage: {
    inputTokens: number;
    outputTokens: number;
    webSearchCount: number;
    estimatedCostUsd: number;
  };
}

export interface ReviewedSuggestion {
  titleUk: string;
  summaryUk: string;
  sources: TopicSuggestionSource[];
  reasoning?: string;
}
