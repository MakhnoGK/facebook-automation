import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { notificationsApi } from '@/api/notifications';
import { getApiErrorMessage } from '@/lib/api';
import type {
  NotificationPreference,
  NotificationPreferencesResponse,
  SendTestNotificationPayload,
  UpdateNotificationPreferencePatch,
} from '@/types/notifications.types';

export const notificationKeys = {
  all: ['notifications'] as const,
  preferences: () => ['notifications', 'preferences'] as const,
};

export function useNotificationPreferencesQuery() {
  return useQuery<NotificationPreferencesResponse>({
    queryKey: notificationKeys.preferences(),
    queryFn: notificationsApi.getPreferences,
  });
}

export function useUpdateNotificationPreferenceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      eventKey,
      patch,
    }: {
      eventKey: string;
      patch: UpdateNotificationPreferencePatch;
    }) => notificationsApi.updatePreference(eventKey, patch),
    onSuccess: (updated: NotificationPreference) => {
      queryClient.setQueryData<NotificationPreferencesResponse>(
        notificationKeys.preferences(),
        (prev) => {
          if (!prev) {
            return prev;
          }
          return {
            categories: prev.categories.map((category) => ({
              ...category,
              preferences: category.preferences.map((preference) =>
                preference.eventKey === updated.eventKey ? updated : preference,
              ),
            })),
          };
        },
      );
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useSendTestNotificationMutation() {
  return useMutation({
    mutationFn: (payload: SendTestNotificationPayload = {}) =>
      notificationsApi.sendTest(payload),
    onSuccess: () => {
      toast.success('Тестове сповіщення надіслано');
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
