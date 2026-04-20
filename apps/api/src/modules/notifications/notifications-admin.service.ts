import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationLevel } from '@facebook-automation/shared';
import {
  NOTIFICATION_EVENT_BY_KEY,
  NOTIFICATION_EVENT_CATALOG,
  NOTIFICATION_EVENT_CATEGORIES,
  type NotificationEventDefinition,
} from './constants/notification-events.catalog';
import type {
  AdminNotificationCategoryDto,
  AdminNotificationPreferenceDto,
  AdminNotificationPreferencesResponseDto,
  UpdateNotificationPreferenceDto,
} from './dto/admin-notifications.dto';
import { NotificationPreferenceEntity } from './entities/notification-preference.entity';
import { NotificationsAdminRepository } from './notifications-admin.repository';
import { NotificationsService } from './notifications.service';

@Injectable()
export class NotificationsAdminService {
  constructor(
    private readonly notificationsAdminRepository: NotificationsAdminRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getPreferences(): Promise<AdminNotificationPreferencesResponseDto> {
    const preferences = await this.notificationsAdminRepository.findAllPreferences();
    const preferenceByKey = new Map(
      preferences.map((preference) => [preference.eventKey, preference]),
    );

    const dtoByCategory = new Map<string, AdminNotificationPreferenceDto[]>();

    for (const event of NOTIFICATION_EVENT_CATALOG) {
      const preference = preferenceByKey.get(event.eventKey);
      const bucket = dtoByCategory.get(event.category) ?? [];
      bucket.push(toPreferenceDto(event, preference ?? null));
      dtoByCategory.set(event.category, bucket);
    }

    const categories: AdminNotificationCategoryDto[] =
      NOTIFICATION_EVENT_CATEGORIES.map((category) => ({
        key: category.key,
        label: category.label,
        preferences: dtoByCategory.get(category.key) ?? [],
      }));

    return { categories };
  }

  async updatePreference(
    eventKey: string,
    patch: UpdateNotificationPreferenceDto,
  ): Promise<AdminNotificationPreferenceDto> {
    const event = NOTIFICATION_EVENT_BY_KEY.get(eventKey);

    if (event === undefined) {
      throw new NotFoundException(`Unknown notification event "${eventKey}"`);
    }

    const existing =
      await this.notificationsAdminRepository.findPreference(eventKey);
    const seed = existing ?? buildDefaultPreference(event);

    if (patch.enabled !== undefined) {
      seed.enabled = patch.enabled;
    }

    if (patch.quietHoursFrom !== undefined) {
      seed.quietHoursFrom = patch.quietHoursFrom;
    }

    if (patch.quietHoursTo !== undefined) {
      seed.quietHoursTo = patch.quietHoursTo;
    }

    const saved = await this.notificationsAdminRepository.upsertPreference(seed);
    return toPreferenceDto(event, saved);
  }

  async sendTestNotification(options: {
    level?: NotificationLevel;
    message?: string;
  }): Promise<{ status: 'sent' }> {
    const level = options.level ?? NotificationLevel.INFO;
    const message = options.message ?? 'Test notification';

    await this.notificationsService.notify({
      eventKey: 'system.test_notification',
      level,
      message,
      throttle: false,
      dedupKey: `test:${Date.now()}`,
      dedupTtlSeconds: 60,
    });

    return { status: 'sent' };
  }
}

const toPreferenceDto = (
  event: NotificationEventDefinition,
  preference: NotificationPreferenceEntity | null,
): AdminNotificationPreferenceDto => ({
  eventKey: event.eventKey,
  category: event.category,
  label: event.label,
  description: event.description,
  severity: event.severity,
  enabled: preference?.enabled ?? event.defaultEnabled,
  quietHoursFrom: preference?.quietHoursFrom ?? null,
  quietHoursTo: preference?.quietHoursTo ?? null,
});

const buildDefaultPreference = (
  event: NotificationEventDefinition,
): NotificationPreferenceEntity => {
  const entity = new NotificationPreferenceEntity();
  entity.eventKey = event.eventKey;
  entity.enabled = event.defaultEnabled;
  entity.quietHoursFrom = null;
  entity.quietHoursTo = null;
  return entity;
};
