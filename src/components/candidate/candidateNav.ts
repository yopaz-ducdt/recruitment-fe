import type { ComponentType, SVGProps } from 'react';
import {
  BellIcon,
  BriefcaseIcon,
  BuildingIcon,
  HistoryIcon,
  SettingsIcon,
  SparkIcon,
  UserIcon,
} from '@/components/admin/AdminIcons';
import { HeartIcon } from '@/components/jobs/icons';
import { FileIcon, TargetIcon, AlarmIcon } from './CandidateIcons';

export interface CandidateNavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export interface CandidateNavGroup {
  label: string;
  items: CandidateNavItem[];
}

/** Account menu, grouped like TopCV's candidate area: job search, CV, profile and settings. */
export const CANDIDATE_NAV: CandidateNavGroup[] = [
  {
    label: 'Quản lý tìm việc',
    items: [
      { to: '/candidate/recommendations', label: 'Việc làm gợi ý', icon: SparkIcon },
      { to: '/candidate/applications', label: 'Việc đã ứng tuyển', icon: BriefcaseIcon },
      { to: '/candidate/saved-jobs', label: 'Việc đã lưu', icon: HeartIcon },
      { to: '/candidate/followed-companies', label: 'Công ty đang theo dõi', icon: BuildingIcon },
      { to: '/candidate/job-alerts', label: 'Thông báo việc làm', icon: AlarmIcon },
    ],
  },
  {
    label: 'Quản lý CV',
    items: [{ to: '/candidate/resumes', label: 'CV của tôi', icon: FileIcon }],
  },
  {
    label: 'Hồ sơ và cài đặt',
    items: [
      { to: '/candidate/profile', label: 'Hồ sơ cá nhân', icon: UserIcon },
      { to: '/candidate/preferences', label: 'Nguyện vọng việc làm', icon: TargetIcon },
      { to: '/candidate/notification-center', label: 'Trung tâm thông báo', icon: BellIcon },
      { to: '/candidate/notifications', label: 'Cài đặt thông báo', icon: HistoryIcon },
      { to: '/candidate/account', label: 'Tài khoản và bảo mật', icon: SettingsIcon },
    ],
  },
];

/** Top navigation, kept short like TopCV's header. */
export const CANDIDATE_TOP_NAV = [
  { to: '/jobs', label: 'Việc làm' },
  { to: '/candidate/recommendations', label: 'Gợi ý từ AI' },
  { to: '/candidate/resumes', label: 'CV của tôi' },
  { to: '/candidate/applications', label: 'Việc đã ứng tuyển' },
];
