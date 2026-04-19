import type {
  NotificationContext,
  NotificationLevel,
} from '@facebook-automation/shared';

export interface NotificationEvent {
  eventKey: string;
  level: NotificationLevel;
  message: string;
  lines?: string[];
  context?: NotificationContext;
  dedupKey?: string;
  dedupTtlSeconds?: number;
  throttle?: boolean;
}

export interface NotificationTemplatePayload {
  eventKey: string;
  level: NotificationLevel;
  message: string;
  lines: string[];
  context?: NotificationContext;
}
