export type NotificationLevel = 'info' | 'warning' | 'error';

export type NotificationEventCategory =
  | 'job_lifecycle'
  | 'generation'
  | 'budget'
  | 'topic_review'
  | 'system';

export interface NotificationPreference {
  eventKey: string;
  category: NotificationEventCategory;
  label: string;
  description: string;
  severity: NotificationLevel;
  enabled: boolean;
  quietHoursFrom: number | null;
  quietHoursTo: number | null;
}

export interface NotificationCategoryGroup {
  key: NotificationEventCategory;
  label: string;
  preferences: NotificationPreference[];
}

export interface NotificationPreferencesResponse {
  categories: NotificationCategoryGroup[];
}

export interface UpdateNotificationPreferencePatch {
  enabled?: boolean;
  quietHoursFrom?: number | null;
  quietHoursTo?: number | null;
}

export interface SendTestNotificationPayload {
  level?: NotificationLevel;
  message?: string;
}
