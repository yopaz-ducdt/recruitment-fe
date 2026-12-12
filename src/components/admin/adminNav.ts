import type { ComponentType, SVGProps } from 'react';
import type { AdminDashboardResponse } from '@/types/adminDashboard';
import {
  BellIcon,
  BuildingCheckIcon,
  CpuIcon,
  DashboardIcon,
  FlagIcon,
  FolderTreeIcon,
  HistoryIcon,
  LayersIcon,
  SettingsIcon,
  SparkIcon,
  TagIcon,
  UserCogIcon,
  UserIcon,
} from './AdminIcons';

export type AdminBadgeTone = 'warning' | 'danger';

export interface AdminNavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Reads a "needs attention" count from the dashboard summary. */
  badge?: (summary: AdminDashboardResponse) => number;
  badgeTone?: AdminBadgeTone;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: 'Tổng quan',
    items: [{ to: '/admin/dashboard', label: 'Bảng điều khiển', icon: DashboardIcon }],
  },
  {
    label: 'Kiểm duyệt',
    items: [
      {
        to: '/admin/companies',
        label: 'Duyệt doanh nghiệp',
        icon: BuildingCheckIcon,
        badge: (summary) => summary.companiesByStatus.PENDING ?? 0,
        badgeTone: 'warning',
      },
      {
        to: '/admin/reports',
        label: 'Báo cáo vi phạm',
        icon: FlagIcon,
        badge: (summary) => summary.openReports,
        badgeTone: 'warning',
      },
      { to: '/admin/users', label: 'Người dùng', icon: UserCogIcon },
    ],
  },
  {
    label: 'Dữ liệu nền',
    items: [
      { to: '/admin/categories', label: 'Danh mục nghề', icon: FolderTreeIcon },
      { to: '/admin/skills', label: 'Từ điển kỹ năng', icon: TagIcon },
    ],
  },
  {
    label: 'Vận hành AI',
    items: [
      {
        to: '/admin/ai-jobs',
        label: 'Tác vụ AI',
        icon: CpuIcon,
        badge: (summary) => summary.failedAiJobs,
        badgeTone: 'danger',
      },
      { to: '/admin/model-versions', label: 'Phiên bản mô hình', icon: LayersIcon },
      { to: '/admin/evaluation', label: 'Đánh giá mô hình', icon: SparkIcon },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { to: '/admin/audit-logs', label: 'Nhật ký hoạt động', icon: HistoryIcon },
      { to: '/admin/settings', label: 'Cài đặt hệ thống', icon: SettingsIcon },
    ],
  },
  {
    label: 'Cá nhân',
    items: [
      { to: '/admin/notification-center', label: 'Thông báo', icon: BellIcon },
      { to: '/admin/account', label: 'Tài khoản', icon: UserIcon },
    ],
  },
];

/** Finds the nav item whose path is the longest prefix of the current pathname. */
export const findAdminNavItem = (pathname: string): AdminNavItem | undefined =>
  ADMIN_NAV.flatMap((group) => group.items)
    .filter((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];
