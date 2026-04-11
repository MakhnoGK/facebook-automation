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

export interface PostSourceReference {
  url: string;
  title: string;
}

export interface ScorerDimensions {
  [key: string]: number;
  hook: number;
  clarity: number;
  engagement_potential: number;
  topic_relevance: number;
  share_worthiness: number;
}

export type PostSourceName = 'arxiv' | 'devto' | 'nasa_apod' | 'reddit' | 'manual';
export type PostRecommendation = 'top' | 'standard' | 'review';
export type PostCreatedBy = 'automated' | 'manual_assisted';

export interface Post {
  id: number;
  sourceUrl: string;
  sourceTitle: string;
  sourceName: PostSourceName;
  rawContent: string;
  generatedText: string | null;
  imageUrl: string | null;
  imagePrompt: string | null;
  status: PostStatus;
  createdBy: PostCreatedBy;
  sources: PostSourceReference[];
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
  contentVersionsCount?: number;
  imagesCount?: number;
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
  includeCounts?: boolean;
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

export interface CreateManualPostPayload {
  rawContext: string;
  sourceUrl?: string;
}

export type PostVersionCreatedBy =
  | 'automated'
  | 'scorer_improvement'
  | 'manual_regeneration';

export interface PostVersionScore {
  value?: number;
  recommendation?: PostRecommendation | string;
  dimensions?: ScorerDimensions | null;
  reasoning?: string | null;
  suggestedForGroups?: boolean;
}

export interface PostContentVersion {
  id: string;
  postId: number;
  textContent: string;
  imagePrompt: string | null;
  score: PostVersionScore | null;
  scorerSuggestions: string | null;
  createdBy: PostVersionCreatedBy;
  isActive: boolean;
  createdAt: string;
}

export type PostImageSource = 'generated' | 'uploaded';

export interface PostImage {
  id: string;
  postId: number;
  url: string;
  storagePath: string | null;
  promptUsed: string | null;
  source: PostImageSource;
  isActive: boolean;
  createdAt: string;
}
