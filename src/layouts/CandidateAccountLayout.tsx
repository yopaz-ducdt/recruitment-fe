import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CANDIDATE_NAV } from '@/components/candidate/candidateNav';
import { SidebarToggle } from '@/components/ui/SidebarToggle';
import { useSidebarCollapse } from '@/hooks/useSidebarCollapse';
import { useAuth } from '@/hooks/useAuth';
import { isNotFound } from '@/utils/httpStatus';
import { candidateApi, candidateKeys } from '@/services/candidateApi';
import { resumeApi, resumeKeys } from '@/services/resumeApi';
import { computeProfileCompletion } from '@/utils/profileCompletion';

const itemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-control px-3 py-2 text-sm transition-colors ${
    isActive ? 'bg-primary-soft font-semibold text-primary' : 'text-ink hover:bg-surface-muted hover:text-primary'
  }`;

const pillClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
    isActive ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-muted hover:text-ink'
  }`;

function ProfileSummary() {
  const { user } = useAuth();
  const profileQuery = useQuery({
    queryKey: candidateKeys.profile(),
    queryFn: candidateApi.getProfile,
    retry: (count, error) => !isNotFound(error) && count < 1,
    staleTime: 60_000,
  });
  const preferencesQuery = useQuery({
    queryKey: candidateKeys.preferences(),
    queryFn: candidateApi.getPreferences,
    retry: (count, error) => !isNotFound(error) && count < 1,
    staleTime: 60_000,
  });
  const resumesQuery = useQuery({
    queryKey: resumeKeys.list(0, 1),
    queryFn: () => resumeApi.list(0, 1),
    staleTime: 60_000,
  });

  const profile = profileQuery.data ?? null;
  const { percent, steps } = computeProfileCompletion({
    profile,
    preferences: preferencesQuery.data ?? null,
    resumeCount: resumesQuery.data?.totalElements ?? 0,
  });
  const name = profile?.fullName?.trim() || user?.email || 'Ứng viên';
  const nextStep = steps.find((step) => !step.done);

  return (
    <div className="border-b border-line p-4">
      <div className="flex items-center gap-3">
        {profile?.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt="Ảnh đại diện"
            className="size-12 shrink-0 rounded-full object-cover ring-4 ring-primary-soft"
          />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-white uppercase ring-4 ring-primary-soft">
            {name.charAt(0)}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-[11px] text-muted">Chào bạn trở lại,</p>
          <p className="truncate text-sm font-bold text-ink-strong">{name}</p>
          <p className="truncate text-xs text-muted">{profile?.headline || 'Chưa có chức danh'}</p>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">Hồ sơ hoàn thiện</span>
          <span className="font-bold text-primary tabular-nums">{percent}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
        </div>
        {nextStep ? (
          <Link to={nextStep.to} className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">
            Tiếp theo: {nextStep.label} →
          </Link>
        ) : (
          <p className="mt-2 text-xs text-muted">Hồ sơ đầy đủ, AI gợi ý việc chính xác hơn.</p>
        )}
      </div>
    </div>
  );
}

/** Two-column account area: TopCV-style menu on the left, page on the right. */
export const CandidateAccountLayout: React.FC = () => {
  const { collapsed, toggle } = useSidebarCollapse();

  return (
    <div
      className={`grid grid-cols-1 items-start gap-5 transition-[grid-template-columns] duration-300 ease-in-out motion-reduce:transition-none ${
        collapsed ? 'lg:grid-cols-[0px_minmax(0,1fr)]' : 'lg:grid-cols-[260px_minmax(0,1fr)]'
      }`}
    >
      <div className="relative hidden min-w-0 lg:sticky lg:top-20 lg:block">
        <div className="overflow-hidden rounded-panel">
          <aside
            inert={collapsed}
            className={`w-[260px] overflow-hidden rounded-panel border border-line bg-surface shadow-panel transition-[translate,opacity] duration-300 ease-in-out motion-reduce:transition-none ${
              collapsed ? '-translate-x-full opacity-0' : ''
            }`}
          >
            <ProfileSummary />
            <nav aria-label="Menu tài khoản ứng viên" className="space-y-4 p-3">
              {CANDIDATE_NAV.map((group) => (
                <div key={group.label}>
                  <p className="mb-1 px-3 text-[11px] font-semibold tracking-wide text-muted-light uppercase">{group.label}</p>
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.to}>
                          <NavLink to={item.to} className={itemClass}>
                            <Icon className="size-[18px] shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>
        </div>
        <SidebarToggle collapsed={collapsed} onToggle={toggle} className="top-4" />
      </div>

      <div className="min-w-0 space-y-4">
        <nav
          aria-label="Menu tài khoản ứng viên"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
        >
          {CANDIDATE_NAV.flatMap((group) => group.items).map((item) => (
            <NavLink key={item.to} to={item.to} className={pillClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Outlet />
      </div>
    </div>
  );
};
