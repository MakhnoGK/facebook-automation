import type { NotificationLevel } from '../enums';
import type { NotificationContext } from '../types';

export interface INotificationChannel {
  send(
    level: NotificationLevel,
    message: string,
    context?: NotificationContext,
  ): Promise<void>;
}
