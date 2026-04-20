import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NOTIFICATION_CHANNEL_TOKEN } from '@facebook-automation/shared';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { NotificationLogEntity } from './entities/notification-log.entity';
import { NotificationPreferenceEntity } from './entities/notification-preference.entity';
import { NotificationsAdminRepository } from './notifications-admin.repository';
import { NotificationsAdminService } from './notifications-admin.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';
import { TelegramNotificationChannel } from './telegram-notification.channel';
import { TelegramTemplatesService } from './telegram-templates.service';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([
      NotificationPreferenceEntity,
      NotificationLogEntity,
    ]),
  ],
  controllers: [NotificationsController],
  providers: [
    ApiKeyGuard,
    TelegramNotificationChannel,
    TelegramTemplatesService,
    NotificationsRepository,
    NotificationsService,
    NotificationsAdminRepository,
    NotificationsAdminService,
    {
      provide: NOTIFICATION_CHANNEL_TOKEN,
      useExisting: NotificationsService,
    },
  ],
  exports: [
    NOTIFICATION_CHANNEL_TOKEN,
    NotificationsService,
    NotificationsAdminService,
  ],
})
export class NotificationsModule {}
