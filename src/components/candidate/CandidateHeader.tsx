import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BellIcon, LogoutIcon, MenuIcon, CloseIcon } from '@/components/admin/AdminIcons';
import { useAuth } from '@/hooks/useAuth';
import { notificationApi, notificationKeys } from '@/services/notificationApi';
import { candidateApi, candidateKeys } from '@/services/candidateApi';
import { isNotFound } from '@/utils/httpStatus';
import { CANDIDATE_NAV, CANDIDATE_TOP_NAV } from './candidateNav';
import { ChevronDownSmallIcon } from './CandidateIcons';

const WORKSPACE_HOME: Record<string, { to: string; label: string }> = {
  RECRUITER: { to: '/recruiter/dashboard', label: 'Vào trang nhà tuyển dụng' },
  ADMIN: { to: '/admin/dashboard', label: 'Vào trang quản trị' },
};

const topNavClass = ({ isActive }: { isActive: boolean }) =>
  `relative flex h-16 items-center px-3 text-[15px] font-semibold whitespace-nowrap transition-colors ${
    isActive ? 'text-primary after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary' : 'text-ink-strong hover:text-primary'
  }`;

/** Candidate and guest header, modelled on TopCV: short top menu, account menu behind the avatar. */
export const CandidateHeader: React.FC = () => {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobilePath, setMobilePath] = useState<string | null>(null);
  const mobileOpen = mobilePath === location.pathname;
  const menuRef = useRef<HTMLDivElement>(null);
  const isCandidate = user?.role === 'CANDIDATE';

  const unreadQuery = useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: notificationApi.unreadCount,
    enabled: isCandidate,
    refetchInterval: 60_000,
  });
  const unreadCount = unreadQuery.data?.count ?? 0;
  const profileQuery = useQuery({
    queryKey: candidateKeys.profile(),
    queryFn: candidateApi.getProfile,
    enabled: isCandidate,
    retry: (count, error) => !isNotFound(error) && count < 1,
    staleTime: 60_000,
  });
  const avatarUrl = profileQuery.data?.avatarUrl ?? null;

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const topNav = isCandidate ? CANDIDATE_TOP_NAV : CANDIDATE_TOP_NAV.slice(0, 1);
  const workspace = user && !isCandidate ? WORKSPACE_HOME[user.role] : undefined;
  const initial = (user?.email.charAt(0) ?? 'U').toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Link to="/jobs" className="mr-4 flex shrink-0 items-center gap-2">
          <img src="/logo-icon.png" alt="" className="size-9 shrink-0" />
          <span className="leading-none">
            <span className="block text-lg font-extrabold tracking-tight text-ink-strong">
              Easy<span className="text-primary">Job</span>
            </span>
            <span className="hidden text-[10px] font-medium text-muted sm:block">Tìm việc phù hợp nhờ AI</span>
          </span>
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden min-w-0 flex-1 items-center lg:flex">
          {topNav.map((item) => (
            <NavLink key={item.to} to={item.to} className={topNavClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {!user && !isLoading && (
            <>
              <Link
                to="/register"
                className="hidden h-9 items-center rounded-control border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft sm:inline-flex"
              >
                Đăng ký
              </Link>
              <Link
                to="/login"
                state={{ from: location }}
                className="inline-flex h-9 items-center rounded-control bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register-recruiter"
                className="hidden h-9 items-center rounded-control bg-ink-strong px-4 text-sm font-semibold text-white transition-colors hover:bg-ink md:inline-flex"
              >
                Nhà tuyển dụng
              </Link>
            </>
          )}

          {workspace && (
            <Link
              to={workspace.to}
              className="inline-flex h-9 items-center rounded-control border border-line px-3 text-sm font-semibold text-ink hover:border-primary hover:text-primary"
            >
              {workspace.label}
            </Link>
          )}

          {isCandidate && (
            <>
              <Link
                to="/candidate/notification-center"
                aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}
                className="relative flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary transition-colors hover:bg-primary hover:text-white"
              >
                <BellIcon className="size-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-danger px-1 text-center text-[10px] leading-5 font-bold text-white tabular-nums">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              <div ref={menuRef} className="relative hidden lg:block">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((open) => !open)}
                  className="flex items-center gap-1.5 rounded-full border border-line py-1 pr-2 pl-1 transition-colors hover:border-primary/50"
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Ảnh đại diện" className="size-8 rounded-full object-cover" />
                  ) : (
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                      {initial}
                    </span>
                  )}
                  <ChevronDownSmallIcon className={`size-4 text-muted transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 mt-2 w-72 overflow-hidden rounded-panel border border-line bg-surface shadow-panel-hover"
                  >
                    <div className="flex items-center gap-3 border-b border-line bg-primary-soft/60 px-4 py-3">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="" className="size-10 rounded-full object-cover" />
                      ) : (
                        <span className="flex size-10 items-center justify-center rounded-full bg-primary font-bold text-white">
                          {initial}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs text-muted">Tài khoản ứng viên</p>
                        <p className="truncate text-sm font-semibold text-ink-strong">{user?.email}</p>
                      </div>
                    </div>
                    <div className="max-h-[60vh] overflow-y-auto py-2">
                      {CANDIDATE_NAV.map((group) => (
                        <div key={group.label} className="py-1">
                          <p className="px-4 pb-1 text-[11px] font-semibold tracking-wide text-muted-light uppercase">
                            {group.label}
                          </p>
                          {group.items.map((item) => {
                            const Icon = item.icon;
                            return (
                              <Link
                                key={item.to}
                                to={item.to}
                                role="menuitem"
                                onClick={() => setMenuOpen(false)}
                                className="flex items-center gap-3 px-4 py-2 text-sm text-ink transition-colors hover:bg-primary-soft hover:text-primary"
                              >
                                <Icon className="size-[18px] text-muted" />
                                {item.label}
                              </Link>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 border-t border-line px-4 py-2.5 text-sm font-medium text-danger hover:bg-danger-soft"
                    >
                      <LogoutIcon className="size-[18px]" />
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {user && !isCandidate && (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Đăng xuất"
              className="flex size-9 items-center justify-center rounded-control border border-line text-muted hover:text-danger"
            >
              <LogoutIcon className="size-5" />
            </button>
          )}

          {isCandidate && (
            <button
              type="button"
              aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobilePath(mobileOpen ? null : location.pathname)}
              className="flex size-10 items-center justify-center rounded-control border border-line text-ink lg:hidden"
            >
              {mobileOpen ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
            </button>
          )}
        </div>
      </div>

      {isCandidate && mobileOpen && (
        <div className="max-h-[75vh] overflow-y-auto border-t border-line bg-surface lg:hidden">
          <nav aria-label="Menu tài khoản" className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
            <Link to="/jobs" className="block rounded-control px-3 py-2.5 text-sm font-semibold text-ink hover:bg-primary-soft">
              Việc làm
            </Link>
            {CANDIDATE_NAV.map((group) => (
              <div key={group.label} className="mt-2">
                <p className="px-3 py-1 text-[11px] font-semibold tracking-wide text-muted-light uppercase">{group.label}</p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="flex items-center gap-3 rounded-control px-3 py-2.5 text-sm text-ink hover:bg-primary-soft hover:text-primary"
                    >
                      <Icon className="size-[18px] text-muted" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium text-danger hover:bg-danger-soft"
            >
              <LogoutIcon className="size-[18px]" />
              Đăng xuất
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
