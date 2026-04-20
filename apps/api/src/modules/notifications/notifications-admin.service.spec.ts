import 'reflect-metadata';
import { NotificationLevel } from '@facebook-automation/shared';
import { NotificationsAdminService } from './notifications-admin.service';
import type { NotificationsAdminRepository } from './notifications-admin.repository';
import type { NotificationsService } from './notifications.service';
import { NotificationPreferenceEntity } from './entities/notification-preference.entity';

describe('NotificationsAdminService', () => {
  const buildRepo = (
    overrides: Partial<NotificationsAdminRepository> = {},
  ): NotificationsAdminRepository =>
    ({
      findAllPreferences: jest.fn().mockResolvedValue([]),
      findPreference: jest.fn().mockResolvedValue(null),
      upsertPreference: jest
        .fn()
        .mockImplementation(async (entity: NotificationPreferenceEntity) => entity),
      ...overrides,
    }) as NotificationsAdminRepository;

  const buildNotifications = (): NotificationsService =>
    ({
      notify: jest.fn().mockResolvedValue(undefined),
    }) as unknown as NotificationsService;

  it('returns catalog defaults when no preferences exist', async () => {
    const service = new NotificationsAdminService(
      buildRepo(),
      buildNotifications(),
    );

    const result = await service.getPreferences();
    const allPrefs = result.categories.flatMap((category) => category.preferences);
    const failedEvent = allPrefs.find((pref) => pref.eventKey === 'job.failed');

    expect(failedEvent?.enabled).toBe(true);
    expect(failedEvent?.severity).toBe(NotificationLevel.ERROR);
    expect(result.categories.map((c) => c.key)).toEqual([
      'job_lifecycle',
      'generation',
      'budget',
      'topic_review',
      'system',
    ]);
  });

  it('merges existing preferences with catalog metadata', async () => {
    const existing = new NotificationPreferenceEntity();
    existing.eventKey = 'job.completed';
    existing.enabled = false;
    existing.quietHoursFrom = 22;
    existing.quietHoursTo = 7;

    const service = new NotificationsAdminService(
      buildRepo({
        findAllPreferences: jest.fn().mockResolvedValue([existing]),
      }),
      buildNotifications(),
    );

    const result = await service.getPreferences();
    const allPrefs = result.categories.flatMap((c) => c.preferences);
    const completedEvent = allPrefs.find(
      (pref) => pref.eventKey === 'job.completed',
    );

    expect(completedEvent?.enabled).toBe(false);
    expect(completedEvent?.quietHoursFrom).toBe(22);
  });

  it('throws for unknown event keys', async () => {
    const service = new NotificationsAdminService(
      buildRepo(),
      buildNotifications(),
    );

    await expect(
      service.updatePreference('does.not.exist', { enabled: false }),
    ).rejects.toThrow('Unknown notification event');
  });

  it('sends a test notification through the notifications service', async () => {
    const notifications = buildNotifications();
    const service = new NotificationsAdminService(buildRepo(), notifications);

    const result = await service.sendTestNotification({
      level: NotificationLevel.WARNING,
      message: 'hello',
    });

    expect(result).toEqual({ status: 'sent' });
    expect(notifications.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        eventKey: 'system.test_notification',
        level: NotificationLevel.WARNING,
        message: 'hello',
        throttle: false,
      }),
    );
  });
});
