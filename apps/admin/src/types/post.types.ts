export enum PostStatus {
  DRAFT = 'draft',
  GENERATED = 'generated',
  SCORED = 'scored',
  PENDING_REVIEW = 'pending_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PUBLISHED = 'published',
  FB_FAILED = 'fb_failed',
  FB_REJECTED = 'fb_rejected',
}

export interface ScorerDimensions {
  [key: string]: number;
  hook: number;
  clarity: number;
  engagement_potential: number;
  topic_relevance: number;
  share_worthiness: number;
}

export type PostSourceName = 'arxiv' | 'hackernews' | 'reddit';
export type PostRecommendation = 'top' | 'standard' | 'review';

export interface Post {
  id: number;
  sourceUrl: string;
  sourceTitle: string;
  sourceName: PostSourceName;
  generatedText: string | null;
  imageUrl: string | null;
  imagePrompt: string | null;
  status: PostStatus;
  scorerScore: number | null;
  scorerRecommendation: PostRecommendation | null;
  scorerDimensions: ScorerDimensions | null;
  scorerReasoning: string | null;
  scorerImprovement: string | null;
  suggestedForGroups: boolean;
  fbPostId: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface PostStats {
  pendingReview: number;
  approved: number;
  published: number;
  rejected: number;
  suggestedForGroups: number;
}

export interface PostsQueryFilters {
  status?: PostStatus;
  sourceName?: PostSourceName;
  recommendation?: PostRecommendation;
  suggestedForGroups?: boolean;
  orderBy?: 'createdAt' | 'scorerScore' | 'scheduledAt';
  order?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
}

export interface UpdatePostPayload {
  generatedText?: string;
  imagePrompt?: string;
  scheduledAt?: string | null;
}
