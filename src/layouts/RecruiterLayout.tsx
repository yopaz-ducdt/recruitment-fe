import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/Badge';
import { BellIcon, LogoutIcon, MenuIcon } from '@/components/admin/AdminIcons';
import { RecruiterSidebar } from '@/components/recruiter/RecruiterSidebar';
import { buildRecruiterNav, findRecruiterNavItem } from '@/components/recruiter/recruiterNav';
import { SidebarToggle } from '@/components/ui/SidebarToggle';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { useAuth } from '@/hooks/useAuth';
import { useRecruiterProfile } from '@/hooks/useRecruiterProfile';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { notificationApi, notificationKeys } from '@/services/notificationApi';
import { companyStatusMeta } from '@/utils/adminLabels';

function CompanyBanner() {
  const { company, noCompany } = useRecruiterProfile();

  if (noCompany) {
    return (
      <div className="border-b border-primary/20 bg-primary-soft px-4 py-2.5 text-sm sm:px-6 lg:px-8">
        <span className="font-semibold text-ink-strong">Bạn chưa thuộc công ty nào.</span>{' '}
        <span className="text-muted">Đăng ký công ty mới hoặc xin tham gia công ty đã xác minh để đăng tin.</span>{' '}
        <Link to="/recruiter/company" className="font-semibold text-primary hover:underline">
          Đăng ký công ty
        </Link>
        <span className="text-muted"> · </span>
        <Link to="/recruiter/join" className="font-semibold text-primary hover:underline">
          Tham gia công ty
        </Link>
      </div>
    );
  }

  if (!company || company.status === 'VERIFIED') return null;

  const pending = company.status === 'PENDING';
  return (
    <div
      className={`border-b px-4 py-2.5 text-sm sm:px-6 lg:px-8 ${
        pending ? 'border-warning/30 bg-warning-soft text-warning' : 'border-danger/30 bg-danger-soft text-danger'
      }`}
    >
      <span className="font-semibold">
        {pending
          ? 'Công ty đang chờ quản trị viên duyệt.'
          : company.status === 'REJECTED'
            ? 'Hồ sơ công ty bị từ chối.'
            : 'Công ty đang bị tạm khóa.'}
      </span>{' '}
      {pending
        ? 'Tin đăng sẽ chưa hiển thị với ứng viên cho đến khi công ty được xác minh.'
        : 'Xem lý do ở trang Hồ sơ công ty.'}
    </div>
  );
}

export const RecruiterLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;
  const toggleDrawer = useCallback(
    () => setDrawerPath((path) => (path === pathname ? null : pathname)),
    [pathname],
  );
  const { collapsed, toggle } = useSidebarCollapse(toggleDrawer);
  const { company, canManageCompany } = useRecruiterProfile();

  const groups = useMemo(
    () => buildRecruiterNav({ hasCompany: company !== null, canManageCompany }),
    [company, canManageCompany],
  );
  const active = findRecruiterNavItem(groups, pathname);

  const unreadQuery = useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: notificationApi.unreadCount,
    refetchInterval: 60_000,
  });
  const unreadCount = unreadQuery.data?.count ?? 0;

  const joinRequestsQuery = useQuery({
    queryKey: foundationKeys.companyJoinRequests('PENDING'),
    queryFn: () => foundationApi.getCompanyJoinRequests('PENDING'),
    enabled: canManageCompany,
    staleTime: 60_000,
  });
  const pendingJoinRequests = joinRequestsQuery.data?.totalElements ?? 0;

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerPath(null);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div
      className={`min-h-screen bg-canvas transition-[padding] duration-300 ease-in-out motion-reduce:transition-none ${
        collapsed ? '' : 'lg:pl-64'
      }`}
    >
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden w-64 transition-[translate] duration-300 ease-in-out motion-reduce:transition-none lg:block ${
          collapsed ? '-translate-x-full' : ''
        }`}
      >
        <div className="h-full" inert={collapsed}>
          <RecruiterSidebar groups={groups} active={active} pendingJoinRequests={pendingJoinRequests} />
        </div>
        <SidebarToggle
          collapsed={collapsed}
          onToggle={toggle}
          className={`top-[50px] ${collapsed ? 'translate-x-[18px]' : ''}`}
        />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawerPath(null)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            <RecruiterSidebar
              groups={groups}
              active={active}
              pendingJoinRequests={pendingJoinRequests}
              onNavigate={() => setDrawerPath(null)}
              onClose={() => setDrawerPath(null)}
            />
          </aside>
        </div>
      )}

      <div className="sticky top-0 z-20">
        <header className="flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setDrawerPath(pathname)}
            aria-label="Mở menu điều hướng"
            className="flex size-9 items-center justify-center rounded-control border border-line text-ink hover:bg-surface-muted lg:hidden"
          >
            <MenuIcon className="size-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink-strong">{active?.label ?? 'Nhà tuyển dụng'}</p>
          </div>

          {company && (
            <Link
              to="/recruiter/company"
              className="hidden max-w-72 items-center gap-2 rounded-control border border-line px-2.5 py-1.5 transition-colors hover:border-primary/40 md:flex"
            >
              {company.logoUrl ? (
                <img src={company.logoUrl} alt="" className="size-6 shrink-0 rounded-sm object-contain" />
              ) : (
                <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-xs font-bold text-primary uppercase">
                  {company.name.charAt(0)}
                </span>
              )}
              <span className="truncate text-xs font-semibold text-ink">{company.name}</span>
              <Badge variant={companyStatusMeta[company.status].tone} className="shrink-0">
                {companyStatusMeta[company.status].label}
              </Badge>
            </Link>
          )}

          <Link
            to="/recruiter/notification-center"
            aria-label={
              unreadCount > 0 ? `Trung tâm thông báo, ${unreadCount} thông báo chưa đọc` : 'Trung tâm thông báo'
            }
            className="relative flex size-9 items-center justify-center rounded-control border border-line text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
          >
            <BellIcon className="size-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-danger px-1 text-center text-[10px] leading-5 font-bold text-white tabular-nums">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>

          <div className="hidden items-center gap-2.5 border-l border-line pl-3 sm:flex">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white uppercase">
              {user?.email.charAt(0) ?? 'R'}
            </span>
            <p className="hidden max-w-48 truncate text-xs font-semibold text-ink xl:block">{user?.email}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="flex size-9 items-center justify-center rounded-control border border-line text-muted transition-colors hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
          >
            <LogoutIcon className="size-5" />
          </button>
        </header>
        <CompanyBanner />
      </div>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
};
