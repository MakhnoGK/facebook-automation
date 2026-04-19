import type { TriggerFromSuggestionPayload } from '../interfaces/content-generator-client.interface';
import { MockContentGeneratorClient } from './mock-content-generator-client.provider';

describe('MockContentGeneratorClient', () => {
  it('resolves without performing any network call', async () => {
    const client = new MockContentGeneratorClient();
    const payload: TriggerFromSuggestionPayload = {
      source: 'topic_suggestion',
      suggestionId: 'id-1',
      titleUk: 'Тема',
      summaryUk: 'Опис',
      sources: [],
      categorySlug: 'physics',
      categoryNameUk: 'Фізика',
    };

    await expect(client.triggerFromSuggestion(payload)).resolves.toBeUndefined();
  });
});
