import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { TopicReviewConfig } from '../../../config/topic-review.config';
import type { TopicSuggestionsService } from '../topic-suggestions.service';
import { ExpireSuggestionsTask } from './expire-suggestions.task';

type TopicReviewConfigServiceMock = {
  get: jest.Mock<TopicReviewConfig, [string, { infer: true }]>;
};

type TopicSuggestionsServiceMock = {
  expireStaleSuggestions: jest.Mock<Promise<{ expiredCount: number }>, []>;
};

describe('ExpireSuggestionsTask', () => {
  let task: ExpireSuggestionsTask;
  let configService: TopicReviewConfigServiceMock;
  let topicSuggestionsService: TopicSuggestionsServiceMock;

  beforeEach(() => {
    configService = {
      get: jest.fn((_key: string, _options: { infer: true }) => ({
        webSearchEnabled: true,
        lookbackHours: 48,
        suggestionTtlHours: 48,
        cronExpression: '0 6 * * *',
        cronEnabled: true,
      })),
    };
    topicSuggestionsService = {
      expireStaleSuggestions: jest.fn(() =>
        Promise.resolve({ expiredCount: 0 }),
      ),
    };

    task = new ExpireSuggestionsTask(
      configService as unknown as ConfigService<
        {
          topicReview: TopicReviewConfig;
        },
        true
      >,
      topicSuggestionsService as unknown as TopicSuggestionsService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calls the service and logs when stale suggestions were expired', async () => {
    const loggerLogSpy = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);

    topicSuggestionsService.expireStaleSuggestions.mockResolvedValueOnce({
      expiredCount: 2,
    });

    await expect(task.handle()).resolves.toBeUndefined();

    expect(topicSuggestionsService.expireStaleSuggestions).toHaveBeenCalledTimes(1);
    expect(loggerLogSpy).toHaveBeenCalledWith(
      'Expired 2 stale topic suggestions',
    );
  });

  it('logs debug when no stale suggestions were expired', async () => {
    const loggerDebugSpy = jest
      .spyOn(Logger.prototype, 'debug')
      .mockImplementation(() => undefined);
    const loggerLogSpy = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);

    topicSuggestionsService.expireStaleSuggestions.mockResolvedValueOnce({
      expiredCount: 0,
    });

    await expect(task.handle()).resolves.toBeUndefined();

    expect(loggerDebugSpy).toHaveBeenCalledWith(
      'No stale topic suggestions to expire',
    );
    expect(loggerLogSpy).not.toHaveBeenCalled();
  });

  it('catches service errors, logs them, and does not rethrow', async () => {
    const loggerErrorSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const error = new Error('boom');

    topicSuggestionsService.expireStaleSuggestions.mockRejectedValueOnce(error);

    await expect(task.handle()).resolves.toBeUndefined();

    expect(loggerErrorSpy).toHaveBeenCalledWith(
      'Failed to expire stale topic suggestions',
      error.stack,
    );
  });

  it('returns early when cron is disabled', async () => {
    configService.get.mockReturnValueOnce({
      webSearchEnabled: true,
      lookbackHours: 48,
      suggestionTtlHours: 48,
      cronExpression: '0 6 * * *',
      cronEnabled: false,
    });

    await expect(task.handle()).resolves.toBeUndefined();

    expect(topicSuggestionsService.expireStaleSuggestions).not.toHaveBeenCalled();
  });
});
