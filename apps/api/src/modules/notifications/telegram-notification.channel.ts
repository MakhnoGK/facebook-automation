import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  INotificationChannel,
  NotificationContext,
  NotificationLevel,
} from '@facebook-automation/shared';
import type { NotificationsConfig } from '../../config/app.config';

@Injectable()
export class TelegramNotificationChannel
  implements INotificationChannel
{
  private readonly logger = new Logger(TelegramNotificationChannel.name);

  constructor(
    private readonly configService: ConfigService<
      { notifications: NotificationsConfig },
      true
    >,
  ) {}

  async send(
    level: NotificationLevel,
    message: string,
    context?: NotificationContext,
  ): Promise<void> {
    const notifications = this.configService.get('notifications', {
      infer: true,
    });

    if (
      notifications.telegramBotToken.trim() === '' ||
      notifications.telegramChatId.trim() === ''
    ) {
      this.logger.warn(
        'Telegram notification skipped because TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is missing.',
      );
      return;
    }

    const text = this.formatMessage(level, message, context);
    const response = await fetch(
      `https://api.telegram.org/bot${notifications.telegramBotToken}/sendMessage`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: notifications.telegramChatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );

    if (!response.ok) {
      const responseText = await response.text();

      this.logger.error('Telegram notification request failed', {
        level,
        responseText,
        statusCode: response.status,
      });

      throw new Error(
        `Telegram API request failed with status ${response.status}`,
      );
    }
  }

  private formatMessage(
    level: NotificationLevel,
    message: string,
    context?: NotificationContext,
  ): string {
    const lines = [`[${level.toUpperCase()}] ${message}`];

    if (context && Object.keys(context).length > 0) {
      lines.push('');
      lines.push(JSON.stringify(context, null, 2));
    }

    return lines.join('\n');
  }
}
