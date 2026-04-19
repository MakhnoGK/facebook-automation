import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
  INotificationChannel,
  NotificationContext,
  NotificationLevel,
} from '@facebook-automation/shared';
import { NotificationLevel as NotificationSeverity } from '@facebook-automation/shared';
import type IORedis from 'ioredis';
import { REDIS_CONNECTION_TOKEN } from '../queue/queue.constants';
import { NotificationPreferenceEntity } from './entities/notification-preference.entity';
import { NotificationsRepository } from './notifications.repository';
import { TelegramNotificationChannel } from './telegram-notification.channel';
import { TelegramTemplatesService } from './telegram-templates.service';
import type { NotificationEvent } from './types/notification-event';

@Injectable()
export class NotificationsService implements INotificationChannel {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly throttleLimit = 30;

  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly telegramTemplatesService: TelegramTemplatesService,
    private readonly telegramNotificationChannel: TelegramNotificationChannel,
    @Inject(REDIS_CONNECTION_TOKEN)
    private readonly redisConnection: IORedis,
  ) {}

  async send(
    level: NotificationLevel,
    message: string,
    context?: NotificationContext,
  ): Promise<void> {
    const event: NotificationEvent = {
      eventKey: 'legacy.notification',
      level,
      message,
      ...(context !== undefined ? { context } : {}),
    };

    await this.notify(event);
  }

  async notify(event: NotificationEvent): Promise<void> {
    const preference = await this.notificationsRepository.findPreference(
      event.eventKey,
    );

    if (!isNotificationEnabled(preference, event.level)) {
      await this.notificationsRepository.createLog({
        eventKey: event.eventKey,
        channel: 'telegram',
        status: 'skipped',
        payload: serializeEvent(event),
        error: 'Notification disabled by preferences or quiet hours.',
        ...(event.dedupKey !== undefined ? { dedupKey: event.dedupKey } : {}),
      });
      return;
    }

    if (await this.shouldSkipAsDuplicate(event)) {
      await this.notificationsRepository.createLog({
        eventKey: event.eventKey,
        channel: 'telegram',
        status: 'skipped',
        payload: serializeEvent(event),
        error: 'Notification skipped because dedup key already exists.',
        ...(event.dedupKey !== undefined ? { dedupKey: event.dedupKey } : {}),
      });
      return;
    }

    if ((event.throttle ?? true) && (await this.isThrottled())) {
      await this.notificationsRepository.createLog({
        eventKey: event.eventKey,
        channel: 'telegram',
        status: 'throttled',
        payload: serializeEvent(event),
        error: 'Notification throttled by rate limit.',
        ...(event.dedupKey !== undefined ? { dedupKey: event.dedupKey } : {}),
      });
      return;
    }

    const message = this.telegramTemplatesService.render({
      eventKey: event.eventKey,
      level: event.level,
      message: event.message,
      lines: event.lines ?? [],
      ...(event.context !== undefined ? { context: event.context } : {}),
    });

    try {
      await this.telegramNotificationChannel.send(event.level, message);
      await this.notificationsRepository.createLog({
        eventKey: event.eventKey,
        channel: 'telegram',
        status: 'sent',
        payload: serializeEvent(event),
        ...(event.dedupKey !== undefined ? { dedupKey: event.dedupKey } : {}),
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to send notification ${event.eventKey}`, errorMessage);
      await this.notificationsRepository.createLog({
        eventKey: event.eventKey,
        channel: 'telegram',
        status: 'failed',
        payload: serializeEvent(event),
        error: errorMessage,
        ...(event.dedupKey !== undefined ? { dedupKey: event.dedupKey } : {}),
      });
      throw error;
    }
  }

  private async shouldSkipAsDuplicate(event: NotificationEvent): Promise<boolean> {
    if (!event.dedupKey) {
      return false;
    }

    const result = await this.redisConnection.set(
      `notification:dedup:${event.dedupKey}`,
      '1',
      'EX',
      event.dedupTtlSeconds ?? 86_400,
      'NX',
    );

    return result !== 'OK';
  }

  private async isThrottled(): Promise<boolean> {
    const throttleKey = `notification:throttle:${buildDateMinuteKey(new Date())}`;
    const count = await this.redisConnection.incr(throttleKey);

    if (count === 1) {
      await this.redisConnection.expire(throttleKey, 60);
    }

    return count > this.throttleLimit;
  }
}

const serializeEvent = (event: NotificationEvent): Record<string, unknown> => ({
  eventKey: event.eventKey,
  level: event.level,
  message: event.message,
  lines: event.lines ?? [],
  context: event.context ?? null,
});

const buildDateMinuteKey = (date: Date): string =>
  [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
    String(date.getUTCHours()).padStart(2, '0'),
    String(date.getUTCMinutes()).padStart(2, '0'),
  ].join('');

const isNotificationEnabled = (
  preference: NotificationPreferenceEntity | null,
  level: NotificationLevel,
): boolean => {
  if (preference === null) {
    return true;
  }

  if (!preference.enabled) {
    return false;
  }

  if (level === NotificationSeverity.ERROR) {
    return true;
  }

  return !isInQuietHours(preference, new Date());
};

const isInQuietHours = (
  preference: NotificationPreferenceEntity,
  now: Date,
): boolean => {
  if (
    preference.quietHoursFrom === null ||
    preference.quietHoursTo === null
  ) {
    return false;
  }

  const currentHour = now.getHours();

  if (preference.quietHoursFrom === preference.quietHoursTo) {
    return false;
  }

  if (preference.quietHoursFrom < preference.quietHoursTo) {
    return (
      currentHour >= preference.quietHoursFrom &&
      currentHour < preference.quietHoursTo
    );
  }

  return (
    currentHour >= preference.quietHoursFrom ||
    currentHour < preference.quietHoursTo
  );
};
