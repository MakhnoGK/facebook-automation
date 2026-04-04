import { Module } from '@nestjs/common';
import { NOTIFICATION_CHANNEL_TOKEN } from '@facebook-automation/shared';
import { TelegramNotificationChannel } from './telegram-notification.channel';

@Module({
  providers: [
    TelegramNotificationChannel,
    {
      provide: NOTIFICATION_CHANNEL_TOKEN,
      useExisting: TelegramNotificationChannel,
    },
  ],
  exports: [NOTIFICATION_CHANNEL_TOKEN],
})
export class NotificationsModule {}
