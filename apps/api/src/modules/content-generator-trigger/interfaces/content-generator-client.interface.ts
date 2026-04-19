export interface TriggerFromSuggestionPayloadSource {
  url: string;
  title: string;
  publishedAt?: string;
}

export interface TriggerFromSuggestionPayload {
  source: 'topic_suggestion';
  suggestionId: string;
  titleUk: string;
  summaryUk: string;
  sources: TriggerFromSuggestionPayloadSource[];
  categorySlug: string;
  categoryNameUk: string;
  promptHints?: string;
}

export interface IContentGeneratorClient {
  triggerFromSuggestion(payload: TriggerFromSuggestionPayload): Promise<void>;
}
