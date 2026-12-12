export type NotificationType =
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_WITHDRAWN'
  | 'APPLICATION_STATUS_CHANGED'
  | 'FOLLOWED_COMPANY_NEW_JOB'
  | 'JOB_ALERT';

export interface NotificationResponse {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  payload: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationQuery {
  unread: boolean;
  page: number;
  size: number;
}

export interface UnreadCountResponse {
  count: number;
}

export interface ReadAllResponse {
  updated: number;
}
