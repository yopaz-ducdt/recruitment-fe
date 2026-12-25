import type { ComponentType, SVGProps } from 'react';
import {
  BellIcon,
  BriefcaseIcon,
  BuildingIcon,
  DashboardIcon,
  PlusIcon,
  UserCogIcon,
  UserIcon,
  UserPlusIcon,
  UsersGroupIcon,
  SettingsIcon,
} from '@/components/admin/AdminIcons';

export interface RecruiterNavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Extra path prefixes that also highlight this item. */
  matches?: string[];
}

export interface RecruiterNavGroup {
  label: string;
  items: RecruiterNavItem[];
}

interface NavOptions {
  hasCompany: boolean;
  canManageCompany: boolean;
}

export const buildRecruiterNav = ({ hasCompany, canManageCompany }: NavOptions): RecruiterNavGroup[] => [
  {
    label: 'Tuyển dụng',
    items: [
      { to: '/recruiter/dashboard', label: 'Tổng quan', icon: DashboardIcon },
      ...(hasCompany
        ? [
            {
              to: '/recruiter/jobs',
              label: 'Tin tuyển dụng',
              icon: BriefcaseIcon,
              matches: ['/recruiter/jobs/'],
            },
            { to: '/recruiter/jobs/new', label: 'Đăng tin mới', icon: PlusIcon },
            { to: '/recruiter/applicants', label: 'Ứng viên', icon: UsersGroupIcon },
          ]
        : []),
    ],
  },
  {
    label: 'Công ty',
    items: [
      { to: '/recruiter/company', label: hasCompany ? 'Hồ sơ công ty' : 'Đăng ký công ty', icon: BuildingIcon },
      ...(hasCompany
        ? canManageCompany
          ? [
              { to: '/recruiter/members', label: 'Thành viên', icon: UserCogIcon },
              { to: '/recruiter/join-requests', label: 'Yêu cầu tham gia', icon: UserPlusIcon },
            ]
          : []
        : [{ to: '/recruiter/join', label: 'Tham gia công ty', icon: UserPlusIcon }]),
    ],
  },
  {
    label: 'Cá nhân',
    items: [
      { to: '/recruiter/profile', label: 'Hồ sơ của tôi', icon: UserIcon },
      { to: '/recruiter/notification-center', label: 'Thông báo', icon: BellIcon },
      { to: '/recruiter/account', label: 'Tài khoản', icon: SettingsIcon },
    ],
  },
];

/** The item whose path best matches the pathname (exact first, then the longest prefix). */
export const findRecruiterNavItem = (
  groups: RecruiterNavGroup[],
  pathname: string,
): RecruiterNavItem | undefined => {
  const items = groups.flatMap((group) => group.items);
  const exact = items.find((item) => item.to === pathname);
  if (exact) return exact;
  return items
    .filter((item) => [`${item.to}/`, ...(item.matches ?? [])].some((prefix) => pathname.startsWith(prefix)))
    .sort((a, b) => b.to.length - a.to.length)[0];
};
