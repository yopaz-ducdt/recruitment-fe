import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { computeProfileCompletion } from '@/utils/profileCompletion';
import { resumeApi, resumeKeys } from '@/services/resumeApi';
import type { CandidateProfileResponse, CandidatePreferenceResponse } from '@/types/candidate';

interface CandidateSidebarCardProps {
  profile: CandidateProfileResponse | null;
  preferences: CandidatePreferenceResponse | null;
}

export function CandidateSidebarCard({ profile, preferences }: CandidateSidebarCardProps) {
  const resumesQuery = useQuery({
    queryKey: resumeKeys.list(0, 1),
    queryFn: () => resumeApi.list(0, 1),
    staleTime: 60_000,
  });

  const { percent, steps } = computeProfileCompletion({
    profile,
    preferences,
    resumeCount: resumesQuery.data?.totalElements ?? 0,
  });

  const displayName = profile?.fullName?.trim() || profile?.email || 'Ứng viên';
  const headline = profile?.headline?.trim();

  return (
    <div className="space-y-4">
      <div className="rounded-panel border border-line bg-surface p-4 shadow-panel">
        <div className="flex items-center gap-3">
          {profile?.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={displayName}
              className="size-12 shrink-0 rounded-full border border-line object-cover"
            />
          ) : (
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-lg font-bold text-primary">
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink-strong">{displayName}</p>
            <p className="truncate text-[12px] text-muted">{headline || 'Chưa có tiêu đề hồ sơ'}</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-muted">Mức độ hoàn thiện</span>
            <span className="font-bold text-primary tabular-nums">{percent}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          {steps.map((step) => (
            <li key={step.key}>
              <Link
                to={step.to}
                className="flex items-center gap-2 text-[13px] transition-colors hover:text-primary"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    step.done ? 'bg-primary text-white' : 'border border-line bg-surface text-muted'
                  }`}
                >
                  {step.done ? '✓' : ''}
                </span>
                <span className={step.done ? 'text-ink' : 'text-muted'}>{step.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-panel border border-line bg-surface p-4 shadow-panel">
        <h2 className="text-[13px] font-bold text-ink-strong">Tài khoản</h2>
        <dl className="mt-3 space-y-2.5 text-[13px]">
          <div>
            <dt className="text-[11px] text-muted">Email</dt>
            <dd className="mt-0.5 break-all font-medium text-ink">{profile?.email ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted">Cập nhật hồ sơ</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {profile?.updatedAt ? new Date(profile.updatedAt).toLocaleDateString('vi-VN') : 'Chưa cập nhật'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
