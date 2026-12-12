import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { BellIcon } from '@/components/jobs/icons';
import { useAuth } from '@/hooks/useAuth';
import { notificationApi, notificationKeys } from '@/services/notificationApi';
import { notificationCenterPath } from '@/utils/notificationFormat';

export interface WorkspaceNavItem {
  to: string;
  label: string;
  end?: boolean;
}

interface WorkspaceHeaderProps {
  homeTo: string;
  brandLabel: string;
  navItems: WorkspaceNavItem[];
  roleLabel: string;
  roleTone?: 'primary' | 'ai';
  userEmail?: string;
  onLogout: () => void;
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 rounded-control px-2 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors xl:px-3 xl:text-sm ${
    isActive
      ? 'text-primary bg-primary-soft'
      : 'text-muted hover:text-ink hover:bg-surface-muted/40'
  }`;

const menuLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-control px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'text-primary bg-primary-soft'
      : 'text-ink hover:bg-surface-muted'
  }`;

// Matches the small Button style so guest links line up with the logged-in actions.
const authLinkBaseClass =
  'h-8 items-center justify-center rounded-control px-3 text-xs font-semibold leading-none tracking-[0.15px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="size-5">
      <path d="M3.5 6h13M3.5 10h13M3.5 14h13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="size-5">
      <path d="m5.5 5.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  homeTo,
  brandLabel,
  navItems,
  roleLabel,
  roleTone = 'primary',
  userEmail,
  onLogout,
}) => {
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const location = useLocation();
  const { pathname } = location;
  const menuOpen = menuOpenPath === pathname;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { user, isLoading } = useAuth();

  const unreadQuery = useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: notificationApi.unreadCount,
    enabled: !!user,
    refetchInterval: 60_000,
  });
  const unreadCount = unreadQuery.data?.count ?? 0;
  const notificationPath = user ? notificationCenterPath[user.role] : '/'

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpenPath(null);
    };
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setMenuOpenPath(null);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  const roleClass = roleTone === 'ai' ? 'bg-ai/10 text-ai' : 'bg-primary/10 text-primary';

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="relative">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <Link to={homeTo} className="flex shrink-0 items-center gap-2.5">
            <img src="/logo-icon.png" alt="" className="size-8 shrink-0" />
            <span className="text-lg font-bold whitespace-nowrap text-ink">{brandLabel}</span>
          </Link>

          <nav
            aria-label="Điều hướng chính"
            className="hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto py-1 [scrollbar-width:none] lg:flex xl:gap-1 [&::-webkit-scrollbar]:hidden"
          >
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {userEmail && (
              <div className="hidden text-right xl:block">
                <p className="max-w-64 truncate text-xs font-semibold text-ink">{userEmail}</p>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-sm ${roleClass}`}>
                  {roleLabel}
                </span>
              </div>
            )}
            {user && (
              <>
                <Link
                  to={notificationPath}
                  aria-label={
                    unreadCount > 0
                      ? `Trung tâm thông báo, ${unreadCount} thông báo chưa đọc`
                      : 'Trung tâm thông báo'
                  }
                  className="relative flex size-9 items-center justify-center rounded-control border border-line text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
                >
                  <BellIcon className="size-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-danger px-1 text-center text-[10px] font-bold leading-5 text-white tabular-nums">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Button variant="outline" size="sm" className="whitespace-nowrap" onClick={onLogout}>
                  Đăng xuất
                </Button>
              </>
            )}
            {!user && !isLoading && (
              <>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className={`${authLinkBaseClass} inline-flex border border-primary bg-surface text-primary hover:bg-primary-soft`}
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className={`${authLinkBaseClass} hidden bg-primary text-white shadow-sm hover:bg-primary-hover sm:inline-flex`}
                >
                  Đăng ký
                </Link>
              </>
            )}
            <button
              ref={buttonRef}
              type="button"
              aria-label={menuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpenPath(menuOpen ? null : pathname)}
              className="inline-flex size-9 items-center justify-center rounded-control border border-line text-ink transition-colors hover:bg-surface-muted lg:hidden"
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            ref={panelRef}
            className="absolute inset-x-0 top-full z-30 border-b border-line bg-surface shadow-panel lg:hidden"
          >
            <nav
              aria-label="Điều hướng chính"
              className="mx-auto grid max-w-7xl grid-cols-2 gap-1 px-4 py-3 sm:grid-cols-3 sm:px-6 lg:px-8"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpenPath(null)}
                  className={menuLinkClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};
