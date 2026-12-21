import React, { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SidebarToggle } from '@/components/ui/SidebarToggle';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { useAuth } from '@/hooks/useAuth';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { findAdminNavItem } from '@/components/admin/adminNav';
import { BellIcon, LogoutIcon, MenuIcon } from '@/components/admin/AdminIcons';
import { adminDashboardApi, adminDashboardKeys } from '@/services/adminDashboardApi';
import { notificationApi, notificationKeys } from '@/services/notificationApi';

const FIVE_MINUTES = 5 * 60_000;

export const AdminLayout: React.FC = () => {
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

  const summaryQuery = useQuery({
    queryKey: adminDashboardKeys.all,
    queryFn: adminDashboardApi.get,
    staleTime: FIVE_MINUTES,
    refetchInterval: FIVE_MINUTES,
  });

  const unreadQuery = useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: notificationApi.unreadCount,
    refetchInterval: 60_000,
  });
  const unreadCount = unreadQuery.data?.count ?? 0;

  const current = findAdminNavItem(pathname);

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
          <AdminSidebar summary={summaryQuery.data} />
        </div>
        <SidebarToggle
          collapsed={collapsed}
          onToggle={toggle}
          className={`top-[50px] ${collapsed ? 'translate-x-[18px]' : ''}`}
        />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]"
            onClick={() => setDrawerPath(null)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            <AdminSidebar
              summary={summaryQuery.data}
              onNavigate={() => setDrawerPath(null)}
              onClose={() => setDrawerPath(null)}
            />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setDrawerPath(pathname)}
          aria-label="Mở menu điều hướng"
          className="flex size-9 items-center justify-center rounded-control border border-line text-ink hover:bg-surface-muted lg:hidden"
        >
          <MenuIcon className="size-5" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink-strong">
            {current?.label ?? 'Quản trị hệ thống'}
          </p>
        </div>

        <Link
          to="/admin/notification-center"
          aria-label={
            unreadCount > 0
              ? `Trung tâm thông báo, ${unreadCount} thông báo chưa đọc`
              : 'Trung tâm thông báo'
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
          <span className="flex size-9 items-center justify-center rounded-full bg-ink text-sm font-bold text-white uppercase">
            {user?.email.charAt(0) ?? 'A'}
          </span>
          <div className="hidden leading-tight md:block">
            <p className="max-w-52 truncate text-xs font-semibold text-ink">{user?.email}</p>
            <p className="text-[10px] font-bold tracking-wide text-primary uppercase">Quản trị viên</p>
          </div>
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

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
};
