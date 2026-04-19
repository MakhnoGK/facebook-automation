import { NotificationLevel } from '@facebook-automation/shared';
import type { NotificationsRepository } from './notifications.repository';
import type { TelegramNotificationChannel } from './telegram-notification.channel';
import type { TelegramTemplatesService } from './telegram-templates.service';
import { NotificationsService } from './notifications.service';

type NotificationsRepositoryMock = {
  findPreference: jest.Mock<Promise<null>, [string]>;
  createLog: jest.Mock<Promise<void>, [unknown]>;
};

type TelegramTemplatesServiceMock = {
  render: jest.Mock<string, [unknown]>;
};

type TelegramNotificationChannelMock = {
  send: jest.Mock<Promise<void>, [NotificationLevel, string]>;
};

type RedisMock = {
  set: jest.Mock<Promise<'OK' | null>, [string, string, 'EX', number, 'NX']>;
  incr: jest.Mock<Promise<number>, [string]>;
  expire: jest.Mock<Promise<number>, [string, number]>;
};

describe('NotificationsService', () => {
  let notificationsRepository: NotificationsRepositoryMock;
  let telegramTemplatesService: TelegramTemplatesServiceMock;
  let telegramNotificationChannel: TelegramNotificationChannelMock;
  let redisConnection: RedisMock;
  let service: NotificationsService;

  beforeEach(() => {
    notificationsRepository = {
      findPreference: jest.fn().mockResolvedValue(null),
      createLog: jest.fn().mockResolvedValue(undefined),
    };
    telegramTemplatesService = {
      render: jest.fn().mockReturnValue('formatted message'),
    };
    telegramNotificationChannel = {
      send: jest.fn().mockResolvedValue(undefined),
    };
    redisConnection = {
      set: jest.fn().mockResolvedValue('OK'),
      incr: jest.fn().mockResolvedValue(1),
      expire: jest.fn().mockResolvedValue(1),
    };

    service = new NotificationsService(
      notificationsRepository as unknown as NotificationsRepository,
      telegramTemplatesService as unknown as TelegramTemplatesService,
      telegramNotificationChannel as unknown as TelegramNotificationChannel,
      redisConnection as never,
    );
  });

  it('sends formatted notifications and stores a sent log', async () => {
    await service.notify({
      eventKey: 'job.failed',
      level: NotificationLevel.ERROR,
      message: 'Job failed',
      lines: ['Run ID: abc-123'],
    });

    expect(telegramTemplatesService.render).toHaveBeenCalled();
    expect(telegramNotificationChannel.send).toHaveBeenCalledWith(
      NotificationLevel.ERROR,
      'formatted message',
    );
    expect(notificationsRepository.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'job.failed',
        status: 'sent',
      }),
    );
  });

  it('skips duplicate notifications when the dedup key already exists', async () => {
    redisConnection.set.mockResolvedValueOnce(null);

    await service.notify({
      eventKey: 'budget.threshold_80',
      level: NotificationLevel.WARNING,
      message: 'Budget threshold reached',
      dedupKey: 'budget:anthropic:2026-04-19:80',
    });

    expect(telegramNotificationChannel.send).not.toHaveBeenCalled();
    expect(notificationsRepository.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'budget.threshold_80',
        status: 'skipped',
      }),
    );
  });
});
