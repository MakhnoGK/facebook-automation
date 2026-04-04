import { Injectable, NotImplementedException } from '@nestjs/common';
import type {
  INotificationChannel,
  NotificationContext,
  NotificationLevel,
} from '@facebook-automation/shared';

@Injectable()
export class TelegramNotificationChannel
  implements INotificationChannel
{
  async send(
    level: NotificationLevel,
    message: string,
    context?: NotificationContext,
  ): Promise<void> {
    void level;
    void message;
    void context;
    throw new NotImplementedException(
      'TelegramNotificationChannel.send is not implemented yet.',
    );
  }
}
