import type { ConfigService } from '@nestjs/config';
import type { ContentGeneratorConfig } from '../../../config/content-generator.config';
import { ContentGeneratorTriggerError } from '../errors/content-generator-trigger.error';
import type { TriggerFromSuggestionPayload } from '../interfaces/content-generator-client.interface';
import { HttpContentGeneratorClient } from './http-content-generator-client.provider';

type ContentGeneratorConfigServiceMock = {
  get: jest.Mock<ContentGeneratorConfig, [string, { infer: true }]>;
};

const buildPayload = (): TriggerFromSuggestionPayload => ({
  source: 'topic_suggestion',
  suggestionId: '9d8adf20-c3d8-4038-ad40-45fe4b58d5cd',
  titleUk: 'Тема',
  summaryUk: 'Опис',
  sources: [{ url: 'https://example.com', title: 'Source' }],
  categorySlug: 'physics',
  categoryNameUk: 'Фізика',
});

describe('HttpContentGeneratorClient', () => {
  let client: HttpContentGeneratorClient;
  let configService: ContentGeneratorConfigServiceMock;
  let fetchSpy: jest.SpiedFunction<typeof fetch>;

  beforeEach(() => {
    configService = {
      get: jest.fn((_key: string, _options: { infer: true }) => ({
        webhookUrl: 'https://n8n.example.com/webhook/content-generator',
        mockMode: false,
        authHeaderName: 'x-internal-api-key',
        internalApiKey: 'secret-key',
      })),
    };
    fetchSpy = jest.spyOn(globalThis, 'fetch') as unknown as jest.SpiedFunction<
      typeof fetch
    >;

    client = new HttpContentGeneratorClient(
      configService as unknown as ConfigService<
        { contentGenerator: ContentGeneratorConfig },
        true
      >,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('POSTs the payload with the configured auth header', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response('', { status: 200 }) as unknown as Response,
    );

    await client.triggerFromSuggestion(buildPayload());

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://n8n.example.com/webhook/content-generator');
    expect(init?.method).toBe('POST');
    expect(
      (init?.headers as Record<string, string>)['x-internal-api-key'],
    ).toBe('secret-key');
    expect(
      (init?.headers as Record<string, string>)['Content-Type'],
    ).toBe('application/json');
    expect(init?.body).toBe(JSON.stringify(buildPayload()));
  });

  it('throws ContentGeneratorTriggerError with status code on non-2xx response', async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response('webhook error body', { status: 503 }) as unknown as Response,
    );

    await expect(
      client.triggerFromSuggestion(buildPayload()),
    ).rejects.toMatchObject({
      name: 'ContentGeneratorTriggerError',
      statusCode: 503,
      responseBody: 'webhook error body',
    });
  });

  it('throws ContentGeneratorTriggerError on network error', async () => {
    fetchSpy.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    await expect(
      client.triggerFromSuggestion(buildPayload()),
    ).rejects.toBeInstanceOf(ContentGeneratorTriggerError);
  });

  it('throws ContentGeneratorTriggerError when webhookUrl is empty', async () => {
    configService.get.mockReturnValueOnce({
      webhookUrl: '',
      mockMode: false,
      authHeaderName: 'x-internal-api-key',
      internalApiKey: 'secret-key',
    });

    await expect(
      client.triggerFromSuggestion(buildPayload()),
    ).rejects.toMatchObject({
      name: 'ContentGeneratorTriggerError',
      message: 'CONTENT_GENERATOR_WEBHOOK_URL is not configured',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
