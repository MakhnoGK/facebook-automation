import { Injectable } from '@nestjs/common';
import type { NotificationTemplatePayload } from './types/notification-event';

@Injectable()
export class TelegramTemplatesService {
  render(payload: NotificationTemplatePayload): string {
    const lines = [`${resolveEmoji(payload.level)} ${payload.message}`];

    if (payload.lines.length > 0) {
      lines.push('');
      lines.push(...payload.lines);
    }

    if (payload.context && Object.keys(payload.context).length > 0) {
      lines.push('');
      lines.push(JSON.stringify(payload.context, null, 2));
    }

    return lines.join('\n');
  }
}

const resolveEmoji = (level: string): string => {
  if (level === 'error') {
    return '🚨';
  }

  if (level === 'warning') {
    return '⚠️';
  }

  return 'ℹ️';
};
