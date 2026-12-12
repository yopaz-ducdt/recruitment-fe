import type { NotificationResponse, NotificationType } from '@/types/notification';
import type { UserRole } from '@/types/auth';

export const NOTIFICATION_TYPE_META: Record<
  NotificationType,
  { label: string; variant: 'primary' | 'ai' | 'success' | 'warning' | 'neutral' | 'danger' }
> = {
  APPLICATION_SUBMITTED: { label: 'Đơn ứng tuyển mới', variant: 'primary' },
  APPLICATION_WITHDRAWN: { label: 'Ứng viên rút đơn', variant: 'warning' },
  APPLICATION_STATUS_CHANGED: { label: 'Cập nhật đơn ứng tuyển', variant: 'success' },
  FOLLOWED_COMPANY_NEW_JOB: { label: 'Công ty theo dõi có tin mới', variant: 'ai' },
  JOB_ALERT: { label: 'Job alert', variant: 'ai' },
  INTERVIEW_SCHEDULED: { label: 'Lịch phỏng vấn mới', variant: 'primary' },
  INTERVIEW_RESCHEDULED: { label: 'Thay đổi lịch phỏng vấn', variant: 'warning' },
  INTERVIEW_CANCELLED: { label: 'Hủy lịch phỏng vấn', variant: 'danger' },
};

export const notificationCenterPath: Record<UserRole, string> = {
  CANDIDATE: '/candidate/notification-center',
  RECRUITER: '/recruiter/notification-center',
  ADMIN: '/admin/notification-center',
};

const numberFromPayload = (
  payload: Record<string, unknown> | null,
  key: string,
): number | null => {
  const value = payload?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

export const notificationTargetPath = (
  notification: NotificationResponse,
  role: UserRole,
): string | null => {
  if (notification.type === 'APPLICATION_STATUS_CHANGED') {
    return role === 'CANDIDATE' ? '/candidate/applications' : null;
  }
  if (
    notification.type === 'APPLICATION_SUBMITTED' ||
    notification.type === 'APPLICATION_WITHDRAWN'
  ) {
    if (role !== 'RECRUITER') return null;
    const jobId = numberFromPayload(notification.payload, 'jobId');
    return jobId ? `/recruiter/applicants?jobId=${jobId}` : '/recruiter/applicants';
  }
  if (notification.type === 'FOLLOWED_COMPANY_NEW_JOB') {
    const jobId = numberFromPayload(notification.payload, 'jobId');
    return jobId ? `/jobs/${jobId}` : '/jobs';
  }
  if (notification.type === 'JOB_ALERT') {
    const jobIds = notification.payload?.jobIds;
    if (Array.isArray(jobIds)) {
      const firstId = jobIds.find(
        (value): value is number => typeof value === 'number' && Number.isFinite(value),
      );
      if (firstId) return `/jobs/${firstId}`;
    }
    return '/jobs';
  }
  if (
    notification.type === 'INTERVIEW_SCHEDULED' ||
    notification.type === 'INTERVIEW_RESCHEDULED' ||
    notification.type === 'INTERVIEW_CANCELLED'
  ) {
    if (role === 'CANDIDATE') return '/candidate/interviews';
    if (role === 'RECRUITER') return '/recruiter/interviews';
  }
  return null;
};
