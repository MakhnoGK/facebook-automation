import { api } from '@/lib/api';
import type {
  NotificationPreference,
  NotificationPreferencesResponse,
  SendTestNotificationPayload,
  UpdateNotificationPreferencePatch,
} from '@/types/notifications.types';

export const notificationsApi = {
  getPreferences: async (): Promise<NotificationPreferencesResponse> => {
    const response = await api.get<NotificationPreferencesResponse>(
      '/api/notifications/preferences',
    );
    return response.data;
  },
  updatePreference: async (
    eventKey: string,
    patch: UpdateNotificationPreferencePatch,
  ): Promise<NotificationPreference> => {
    const response = await api.put<NotificationPreference>(
      `/api/notifications/preferences/${encodeURIComponent(eventKey)}`,
      patch,
    );
    return response.data;
  },
  sendTest: async (
    payload: SendTestNotificationPayload = {},
  ): Promise<{ status: 'sent' }> => {
    const response = await api.post<{ status: 'sent' }>(
      '/api/notifications/test',
      payload,
    );
    return response.data;
  },
};
