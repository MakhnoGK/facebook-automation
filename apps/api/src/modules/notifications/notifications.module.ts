import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NOTIFICATION_CHANNEL_TOKEN } from '@facebook-automation/shared';
import { NotificationLogEntity } from './entities/notification-log.entity';
import { NotificationPreferenceEntity } from './entities/notification-preference.entity';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';
import { TelegramNotificationChannel } from './telegram-notification.channel';
import { TelegramTemplatesService } from './telegram-templates.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NotificationPreferenceEntity,
      NotificationLogEntity,
    ]),
  ],
  providers: [
    TelegramNotificationChannel,
    TelegramTemplatesService,
    NotificationsRepository,
    NotificationsService,
    {
      provide: NOTIFICATION_CHANNEL_TOKEN,
      useExisting: NotificationsService,
    },
  ],
  exports: [NOTIFICATION_CHANNEL_TOKEN, NotificationsService],
})
export class NotificationsModule {}
