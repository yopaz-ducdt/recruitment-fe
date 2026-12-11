import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  NotificationQuery,
  NotificationResponse,
  ReadAllResponse,
  UnreadCountResponse,
} from '@/types/notification';

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (query: NotificationQuery) => [...notificationKeys.lists(), query] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
};

export const notificationApi = {
  /** GET /api/me/notifications */
  list: async (query: NotificationQuery): Promise<PageResponse<NotificationResponse>> =>
    unwrap(
      await apiClient.get('/me/notifications', {
        params: {
          ...(query.unread ? { unread: true } : {}),
          page: query.page,
          size: query.size,
        },
      }),
    ),

  /** GET /api/me/notifications/unread-count */
  unreadCount: async (): Promise<UnreadCountResponse> =>
    unwrap(await apiClient.get('/me/notifications/unread-count')),

  /** PATCH /api/me/notifications/{id}/read */
  markRead: async (id: number): Promise<NotificationResponse> =>
    unwrap(await apiClient.patch(`/me/notifications/${id}/read`)),

  /** PATCH /api/me/notifications/read-all */
  markAllRead: async (): Promise<ReadAllResponse> =>
    unwrap(await apiClient.patch('/me/notifications/read-all')),
};
