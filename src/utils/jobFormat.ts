import type { EmploymentType, ExperienceLevel, WorkMode } from '@/types/job';

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: 'Toàn thời gian',
  PART_TIME: 'Bán thời gian',
  CONTRACT: 'Hợp đồng',
  INTERNSHIP: 'Thực tập',
  FREELANCE: 'Tự do',
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ONSITE: 'Tại văn phòng',
  HYBRID: 'Hybrid',
  REMOTE: 'Remote',
};

export const EXPERIENCE_LEVEL_LABELS: Record<ExperienceLevel, string> = {
  INTERN: 'Thực tập sinh',
  FRESHER: 'Mới tốt nghiệp',
  JUNIOR: 'Nhân viên',
  MIDDLE: 'Chuyên viên',
  SENIOR: 'Senior',
  LEAD: 'Trưởng nhóm / Quản lý',
};

export const SORT_LABELS: Record<'RELEVANT' | 'RECENT' | 'SALARY_DESC', string> = {
  RELEVANT: 'Phù hợp nhất',
  RECENT: 'Ngày đăng',
  SALARY_DESC: 'Lương cao nhất',
};

export const SALARY_RANGES: { value: number; label: string }[] = [
  { value: 10_000_000, label: 'Từ 10 triệu' },
  { value: 15_000_000, label: 'Từ 15 triệu' },
  { value: 20_000_000, label: 'Từ 20 triệu' },
  { value: 30_000_000, label: 'Từ 30 triệu' },
  { value: 50_000_000, label: 'Từ 50 triệu' },
];

const trimAmount = (value: number): string =>
  value.toFixed(1).replace(/\.0$/, '').replace('.', ',');

const formatVnd = (value: number): { amount: string; unit: string } => {
  if (value >= 1_000_000_000) {
    return { amount: trimAmount(value / 1_000_000_000), unit: 'tỷ' };
  }
  if (value >= 1_000_000) {
    return { amount: trimAmount(value / 1_000_000), unit: 'triệu' };
  }
  return { amount: value.toLocaleString('vi-VN'), unit: 'đ' };
};

export const formatSalary = (
  min: number | null,
  max: number | null,
  currency = 'VND',
): string => {
  if (min === null && max === null) {
    return 'Thỏa thuận';
  }

  if (currency !== 'VND') {
    const format = (value: number) => `${value.toLocaleString('vi-VN')} ${currency}`;
    if (min === null) return `Đến ${format(max as number)}`;
    if (max === null || max === min) return `Từ ${format(min)}`;
    return `${format(min)} - ${format(max)}`;
  }

  if (min === null) {
    const upper = formatVnd(max as number);
    return `Đến ${upper.amount} ${upper.unit}`;
  }
  if (max === null || max === min) {
    const lower = formatVnd(min);
    return `Từ ${lower.amount} ${lower.unit}`;
  }

  const lower = formatVnd(min);
  const upper = formatVnd(max);
  if (lower.unit === upper.unit) {
    return `${lower.amount} - ${upper.amount} ${upper.unit}`;
  }
  return `${min.toLocaleString('vi-VN')} - ${max.toLocaleString('vi-VN')} đ`;
};

export const formatDate = (iso: string): string => {
  const date = new Date(iso);
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const formatRelativeDate = (iso: string): string => {
  const published = new Date(iso);
  const diffDays = Math.floor((Date.now() - published.getTime()) / 86_400_000);
  if (Number.isNaN(diffDays) || diffDays < 0) return formatDate(iso);
  if (diffDays === 0) return 'Hôm nay';
  if (diffDays === 1) return '1 ngày trước';
  if (diffDays < 30) return `${diffDays} ngày trước`;
  return formatDate(iso);
};

export const isNewJob = (iso: string): boolean => {
  const published = new Date(iso).getTime();
  return Date.now() - published <= 3 * 86_400_000;
};
