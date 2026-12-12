import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { ProfileForm } from './ProfileForm';
import type { ApiErrorResponse } from '@/types/api';
import type { CompanyStatus, MembershipRole } from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';

const isNotFound = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) && error.response?.status === 404;

const COMPANY_STATUS_LABEL: Record<CompanyStatus, string> = {
  PENDING: 'Chờ duyệt',
  VERIFIED: 'Đã xác minh',
  REJECTED: 'Bị từ chối',
  SUSPENDED: 'Tạm ngưng',
};

const COMPANY_STATUS_VARIANT: Record<
  CompanyStatus,
  'warning' | 'success' | 'danger' | 'neutral'
> = {
  PENDING: 'warning',
  VERIFIED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'neutral',
};

const MEMBERSHIP_ROLE_LABEL: Record<MembershipRole, string> = {
  OWNER: 'Chủ sở hữu',
  ADMIN: 'Quản trị viên',
  MEMBER: 'Thành viên',
};

export function RecruiterProfilePage() {
  const queryClient = useQueryClient();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: foundationKeys.recruiterProfile(),
    queryFn: foundationApi.getRecruiterProfile,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 1,
  });

  const updateProfile = useMutation({
    mutationFn: foundationApi.updateRecruiterProfile,
    onSuccess: async (profile) => {
      queryClient.setQueryData(foundationKeys.recruiterProfile(), profile);
      setFieldErrors({});
      setFormError(null);
      setNotice('Đã lưu hồ sơ nhà tuyển dụng.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.recruiterProfile() });
    },
    onError: (error) => {
      const extracted = extractApiErrors(error);
      setNotice(null);
      setFormError(extracted.generalError);
      setFieldErrors(extracted.fieldErrors);
    },
  });

  if (profileQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-72 w-full rounded-panel" />
          <Skeleton className="h-64 w-full rounded-panel" />
        </div>
      </div>
    );
  }

  if (isNotFound(profileQuery.error)) {
    return (
      <div className="space-y-5">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Không gian nhà tuyển dụng
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Hồ sơ nhà tuyển dụng</h1>
        </header>
        <Card className="py-10 text-center">
          <h2 className="text-base font-semibold text-ink-strong">Bạn chưa có hồ sơ nhà tuyển dụng</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted">
            Hồ sơ được tạo khi bạn đăng ký công ty hoặc khi yêu cầu gia nhập một công ty đã xác
            minh được chấp nhận.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link to="/recruiter/company">
              <Button size="sm">Đăng ký công ty</Button>
            </Link>
            <Link to="/recruiter/join">
              <Button size="sm" variant="outline">
                Gia nhập công ty
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (profileQuery.error) {
    return <Alert type="error" message={profileQuery.error.message} />;
  }

  const profile = profileQuery.data;
  if (!profile) return null;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Không gian nhà tuyển dụng
        </p>
        <h1 className="mt-2 text-[26px] font-bold leading-8 text-ink-strong sm:text-3xl">
          Hồ sơ nhà tuyển dụng
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
          Thông tin liên hệ hiển thị với ứng viên khi bạn xử lý hồ sơ.
        </p>
      </header>

      {notice && <Alert type="success" message={notice} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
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

        <Card className="space-y-3 lg:sticky lg:top-20">
          <div className="flex items-start gap-3">
            <CompanyLogo
              name={profile.company.name}
              logoUrl={profile.company.logoUrl}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-ink-strong">{profile.company.name}</h2>
                <Badge variant={COMPANY_STATUS_VARIANT[profile.company.status]}>
                  {COMPANY_STATUS_LABEL[profile.company.status]}
                </Badge>
              </div>
            </div>
          </div>

          <dl className="space-y-2 text-[13px]">
            <div>
              <dt className="text-[11px] text-muted">Vai trò của bạn</dt>
              <dd className="font-medium text-ink">
                {MEMBERSHIP_ROLE_LABEL[profile.membershipRole]}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">Mã số thuế</dt>
              <dd className="font-medium text-ink">{profile.company.taxCode}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">Lĩnh vực</dt>
              <dd className="font-medium text-ink">{profile.company.industry || '—'}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">Quy mô</dt>
              <dd className="font-medium text-ink">{profile.company.sizeRange || '—'}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">Địa chỉ</dt>
              <dd className="font-medium text-ink">{profile.company.address || '—'}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-muted">Tham gia từ</dt>
              <dd className="font-medium text-ink">
                {new Date(profile.joinedAt).toLocaleDateString('vi-VN')}
              </dd>
            </div>
          </dl>

          {profile.company.status !== 'VERIFIED' && (
            <Alert
              type="info"
              message="Công ty cần được xác minh trước khi có thể đăng tin tuyển dụng."
            />
          )}

          <Link
            to="/recruiter/company"
            className="inline-block text-sm font-semibold text-primary hover:text-primary-strong"
          >
            Quản lý hồ sơ công ty →
          </Link>
        </Card>
      </div>
    </div>
  );
}
