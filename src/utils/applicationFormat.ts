import type { ApplicationStatus } from '@/types/application';
import type { MatchStatus } from '@/types/matching';

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; variant: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' }
> = {
  APPLIED: { label: 'Đã ứng tuyển', variant: 'primary' },
  REVIEWING: { label: 'Đang xem xét', variant: 'warning' },
  INTERVIEWING: { label: 'Phỏng vấn', variant: 'warning' },
  OFFERED: { label: 'Đề nghị nhận việc', variant: 'success' },
  HIRED: { label: 'Đã tuyển', variant: 'success' },
  REJECTED: { label: 'Từ chối', variant: 'danger' },
  WITHDRAWN: { label: 'Đã rút', variant: 'neutral' },
};

export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  'APPLIED',
  'REVIEWING',
  'INTERVIEWING',
  'OFFERED',
  'HIRED',
  'REJECTED',
  'WITHDRAWN',
];

/** The candidate may withdraw while the recruiter has not reached a final decision. */
export const isApplicationOpen = (status: ApplicationStatus): boolean =>
  status === 'APPLIED' ||
  status === 'REVIEWING' ||
  status === 'INTERVIEWING' ||
  status === 'OFFERED';

/** Mirrors the application state machine in `RecruiterApplicationService`. */
export const NEXT_APPLICATION_STATUSES: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: ['REVIEWING', 'REJECTED'],
  REVIEWING: ['INTERVIEWING', 'REJECTED'],
  INTERVIEWING: ['OFFERED', 'REJECTED'],
  OFFERED: ['HIRED', 'REJECTED'],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export const MATCH_STATUS_META: Record<
  MatchStatus,
  { label: string; variant: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' }
> = {
  READY: { label: 'Đã đối sánh', variant: 'success' },
  PENDING: { label: 'Đang đối sánh', variant: 'warning' },
  UNAVAILABLE: { label: 'Chưa có dữ liệu', variant: 'neutral' },
};
