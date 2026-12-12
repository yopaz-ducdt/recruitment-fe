import type {
  CandidateInterviewResponse,
  InterviewResponse,
  InterviewScope,
  InterviewStatus,
  InterviewType,
} from '@/types/interview';

type BadgeVariant = 'neutral' | 'primary' | 'ai' | 'success' | 'warning' | 'danger';

export const INTERVIEW_STATUS_META: Record<
  InterviewStatus,
  { label: string; variant: BadgeVariant }
> = {
  SCHEDULED: { label: 'Đã lên lịch', variant: 'primary' },
  RESCHEDULED: { label: 'Đã đổi lịch', variant: 'warning' },
  COMPLETED: { label: 'Đã hoàn thành', variant: 'success' },
  CANCELLED: { label: 'Đã hủy', variant: 'neutral' },
};

export const INTERVIEW_TYPE_META: Record<
  InterviewType,
  { label: string; variant: BadgeVariant }
> = {
  ONLINE: { label: 'Trực tuyến', variant: 'ai' },
  OFFLINE: { label: 'Tại văn phòng', variant: 'neutral' },
};

export const CANDIDATE_RESPONSE_META: Record<
  CandidateInterviewResponse,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: 'Chờ ứng viên xác nhận', variant: 'warning' },
  CONFIRMED: { label: 'Ứng viên đã xác nhận', variant: 'success' },
  DECLINED: { label: 'Ứng viên từ chối', variant: 'danger' },
};

export const INTERVIEW_SCOPE_LABEL: Record<InterviewScope, string> = {
  UPCOMING: 'Sắp tới',
  PAST: 'Đã qua',
  ALL: 'Tất cả',
};

export const isInterviewUpcoming = (
  interview: Pick<InterviewResponse, 'status' | 'scheduledAt'>,
): boolean =>
  (interview.status === 'SCHEDULED' || interview.status === 'RESCHEDULED') &&
  new Date(interview.scheduledAt).getTime() > Date.now();

export const formatInterviewDuration = (minutes: number): string => `${minutes} phút`;

export const formatInterviewTime = (iso: string, durationMinutes: number): string => {
  const start = new Date(iso);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const date = start.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const startTime = start.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endTime = end.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${date} · ${startTime} - ${endTime}`;
};

export const toDateTimeLocalValue = (iso: string): string => {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
};

export const defaultInterviewDateTimeValue = (): string => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(9, 0, 0, 0);
  return toDateTimeLocalValue(date.toISOString());
};
