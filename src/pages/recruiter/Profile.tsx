import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';
import { useRecruiterProfile } from '@/hooks/useRecruiterProfile';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { companyStatusMeta, membershipRoleLabel } from '@/utils/adminLabels';
import { extractApiErrors } from '@/utils/validation';
import { ProfileForm } from './ProfileForm';

export function RecruiterProfilePage() {
  const queryClient = useQueryClient();
  const { profile, noCompany, query } = useRecruiterProfile();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const updateProfile = useMutation({
    mutationFn: foundationApi.updateRecruiterProfile,
    onSuccess: async (updated) => {
      queryClient.setQueryData(foundationKeys.recruiterProfile(), updated);
      setFieldErrors({});
      setFormError(null);
      setNotice('Đã lưu hồ sơ.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.recruiterProfile() });
    },
    onError: (error) => {
      const extracted = extractApiErrors(error);
      setNotice(null);
      setFormError(extracted.generalError);
      setFieldErrors(extracted.fieldErrors);
    },
  });

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-72 w-full rounded-panel" />
          <Skeleton className="h-64 w-full rounded-panel" />
        </div>
      </div>
    );
  }

  if (noCompany) {
    return (
      <div className="space-y-5">
        <AdminPageHeader title="Hồ sơ của tôi" />
        <div className="rounded-panel border border-line bg-surface shadow-panel">
          <EmptyState
            title="Bạn chưa có hồ sơ nhà tuyển dụng"
            description="Hồ sơ được tạo khi bạn đăng ký công ty, hoặc khi yêu cầu tham gia công ty được duyệt."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/recruiter/company">
                  <Button size="sm">Đăng ký công ty</Button>
                </Link>
                <Link to="/recruiter/join">
                  <Button size="sm" variant="outline">
                    Tham gia công ty
                  </Button>
                </Link>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  if (query.error) return <Alert type="error" message={query.error.message} />;
  if (!profile) return null;

  const company = profile.company;

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Hồ sơ của tôi" description="Thông tin liên hệ hiện với ứng viên khi bạn xử lý đơn ứng tuyển." />
      {notice && <Alert type="success" message={notice} />}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <ProfileForm
          key={profile.joinedAt}
          initialValue={profile}
          isPending={updateProfile.isPending}
          error={formError ?? undefined}
          fieldErrors={fieldErrors}
          onSubmit={(payload) => {
            setNotice(null);
            updateProfile.mutate(payload);
          }}
        />

        <aside className="space-y-4 xl:sticky xl:top-24">
          <section className="rounded-panel border border-line bg-surface p-5 shadow-panel">
            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-white uppercase">
                {profile.fullName.charAt(0) || profile.email.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink-strong">{profile.fullName}</p>
                <p className="truncate text-xs text-muted">{profile.jobTitle || 'Chưa có chức vụ'}</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 text-[13px]">
              <dt className="text-muted">Quyền</dt>
              <dd className="text-ink">{membershipRoleLabel[profile.membershipRole]}</dd>
              <dt className="text-muted">Tham gia từ</dt>
              <dd className="text-ink tabular-nums">{new Date(profile.joinedAt).toLocaleDateString('vi-VN')}</dd>
            </dl>
          </section>

          <section className="rounded-panel border border-line bg-surface p-5 shadow-panel">
            <p className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Công ty</p>
            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 truncate font-semibold text-ink-strong">{company.name}</p>
              <Badge variant={companyStatusMeta[company.status].tone}>{companyStatusMeta[company.status].label}</Badge>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
              <dt className="text-muted">Mã số thuế</dt>
              <dd className="text-ink tabular-nums">{company.taxCode}</dd>
              <dt className="text-muted">Ngành</dt>
              <dd className="text-ink">{company.industry || '—'}</dd>
              <dt className="text-muted">Quy mô</dt>
              <dd className="text-ink">{company.sizeRange || '—'}</dd>
            </dl>
            <Link to="/recruiter/company" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
              Hồ sơ công ty →
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
