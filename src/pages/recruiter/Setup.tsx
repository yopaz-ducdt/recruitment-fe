import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
import { ImageUploadButton } from '@/components/common/ImageUploadButton';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { isNotFound } from '@/hooks/useRecruiterProfile';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { CreateCompanyRequest, UpdateCompanyRequest } from '@/types/foundation';
import { companyStatusMeta, formatAdminDateTime, membershipRoleLabel } from '@/utils/adminLabels';
import { extractApiErrors } from '@/utils/validation';
import { CompanyForm } from './CompanyForm';

const STEPS = [
  { title: 'Gửi hồ sơ công ty', description: 'Điền thông tin doanh nghiệp và người đại diện.' },
  { title: 'Quản trị viên xác minh', description: 'Thường trong 1 ngày làm việc. Bạn nhận thông báo khi có kết quả.' },
  { title: 'Đăng tin và nhận hồ sơ', description: 'Tin đăng hiển thị với ứng viên, AI gợi ý ứng viên phù hợp.' },
];

/** Cùng tông viền, chữ và nền với Alert, theo trạng thái duyệt công ty. */
const headerToneClass = {
  neutral: 'border-line bg-surface-muted text-muted',
  primary: 'border-primary/30 bg-primary-soft text-primary',
  ai: 'border-ai/30 bg-ai-soft text-ai',
  success: 'border-success/30 bg-success-soft text-success',
  warning: 'border-warning/30 bg-warning-soft text-warning',
  danger: 'border-danger/30 bg-danger-soft text-danger',
};

export function RecruiterSetup() {
  const queryClient = useQueryClient();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const companyQuery = useQuery({
    queryKey: foundationKeys.company(),
    queryFn: foundationApi.getMyCompany,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 1,
  });

  const onSaved = async (message: string) => {
    setFieldErrors({});
    setFormError(null);
    setNotice(message);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: foundationKeys.company() }),
      queryClient.invalidateQueries({ queryKey: foundationKeys.recruiterProfile() }),
    ]);
  };

  const onFailed = (error: unknown) => {
    const extracted = extractApiErrors(error);
    setNotice(null);
    setFormError(extracted.generalError);
    setFieldErrors(extracted.fieldErrors);
  };

  const createCompany = useMutation({
    mutationFn: (payload: CreateCompanyRequest) => foundationApi.createCompany(payload),
    onSuccess: () => onSaved('Đã gửi đăng ký công ty. Vui lòng chờ quản trị viên duyệt.'),
    onError: onFailed,
  });

  const updateCompany = useMutation({
    mutationFn: (payload: UpdateCompanyRequest) => foundationApi.updateMyCompany(payload),
    onSuccess: () => onSaved('Đã lưu thông tin công ty.'),
    onError: onFailed,
  });

  const [logoError, setLogoError] = useState<string | null>(null);

  const uploadLogo = useMutation({
    mutationFn: (file: File) => foundationApi.uploadMyCompanyLogo(file),
    onSuccess: async () => {
      setLogoError(null);
      setNotice('Đã cập nhật logo công ty.');
      // The header reads the logo from the recruiter profile, so it must refresh too.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: foundationKeys.company() }),
        queryClient.invalidateQueries({ queryKey: foundationKeys.recruiterProfile() }),
      ]);
    },
    onError: (err) => setLogoError(extractApiErrors(err).generalError),
  });

  if (companyQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-panel" />
        <Skeleton className="h-72 w-full rounded-panel" />
      </div>
    );
  }

  if (companyQuery.error && !isNotFound(companyQuery.error)) {
    return <Alert type="error" message={companyQuery.error.message} />;
  }

  const company = companyQuery.isSuccess ? companyQuery.data : null;
  const isPending = createCompany.isPending || updateCompany.isPending;

  if (!company) {
    return (
      <div className="space-y-5">
        <AdminPageHeader
          title="Đăng ký công ty"
          description="Tạo hồ sơ công ty để bắt đầu tuyển dụng. Bạn sẽ là chủ sở hữu và có thể duyệt đồng nghiệp tham gia sau."
        />
        {notice && <Alert type="success" message={notice} />}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <CompanyForm
            company={null}
            initialFullName=""
            isPending={isPending}
            error={formError ?? undefined}
            fieldErrors={fieldErrors}
            onSubmitCreate={(payload) => createCompany.mutate(payload)}
            onSubmitUpdate={(payload) => updateCompany.mutate(payload)}
          />
          <aside className="space-y-4 xl:sticky xl:top-24">
            <section className="rounded-panel border border-line bg-surface p-5 shadow-panel">
              <p className="mb-4 text-xs font-semibold tracking-wide text-muted uppercase">Quy trình</p>
              <ol className="space-y-4">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink-strong">{step.title}</p>
                      <p className="text-xs leading-5 text-muted">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <section className="rounded-panel border border-line bg-surface p-5 text-sm shadow-panel">
              <p className="font-semibold text-ink-strong">Công ty bạn đã có trên EasyJob?</p>
              <p className="mt-1 text-[13px] leading-5 text-muted">
                Đừng tạo trùng. Hãy xin tham gia để chủ sở hữu duyệt bạn vào công ty.
              </p>
              <Link to="/recruiter/join" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
                Tìm và tham gia công ty →
              </Link>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  const meta = companyStatusMeta[company.status];
  const logoBlockedReason =
    company.status === 'SUSPENDED'
      ? 'Công ty đang bị tạm ngưng nên không thể đổi logo.'
      : company.myRole === 'MEMBER'
        ? 'Chỉ chủ sở hữu và quản lý công ty mới đổi được logo.'
        : null;

  return (
    <div className="space-y-5">
      <section className={`rounded-control border ${headerToneClass[meta.tone]}`}>
        <div className="flex flex-col gap-4 p-3.5 sm:flex-row sm:items-center">
          <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-panel border border-line bg-surface text-3xl font-bold text-primary uppercase">
            {company.logoUrl ? (
              <img src={company.logoUrl} alt="" className="size-full object-cover" />
            ) : (
              company.name.charAt(0)
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-bold">{company.name}</h1>
              <Badge variant={meta.tone} className="border border-current/30 bg-surface!">
                {meta.label}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm">
              MST {company.taxCode} · Quyền của bạn: {membershipRoleLabel[company.myRole]}
              {company.verifiedAt ? ` · Xác minh ${formatAdminDateTime(company.verifiedAt)}` : ''}
            </p>
          </div>
        </div>
      </section>

      {notice && <Alert type="success" message={notice} />}
      {company.reviewNote && company.status !== 'VERIFIED' && (
        <Alert type="warning" title="Ghi chú từ quản trị viên" message={company.reviewNote} />
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <CompanyForm
          key={`${company.id}-${company.status}`}
          company={company}
          initialFullName=""
          isPending={isPending}
          error={formError ?? undefined}
          fieldErrors={fieldErrors}
          onSubmitCreate={(payload) => createCompany.mutate(payload)}
          onSubmitUpdate={(payload) => updateCompany.mutate(payload)}
        />
        <aside className="space-y-4 xl:sticky xl:top-24">
          <section className="rounded-panel border border-line bg-surface p-5 text-sm shadow-panel">
            <p className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Logo công ty</p>
            <div className="flex flex-wrap items-center gap-4">
              <CompanyLogo name={company.name} logoUrl={company.logoUrl} />
              {logoBlockedReason ? (
                <p className="text-[13px] leading-5 text-muted">{logoBlockedReason}</p>
              ) : (
                <ImageUploadButton
                  label="Tải logo lên"
                  isPending={uploadLogo.isPending}
                  error={logoError}
                  onSelect={(file) => uploadLogo.mutate(file)}
                />
              )}
            </div>
          </section>
          <section className="rounded-panel border border-line bg-surface p-5 text-sm shadow-panel">
            <p className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Thành viên công ty</p>
            <p className="text-[13px] leading-5 text-muted">
              Đồng nghiệp tìm công ty theo tên hoặc mã số thuế rồi gửi yêu cầu tham gia. Chủ sở hữu và quản lý duyệt yêu
              cầu.
            </p>
            {company.myRole !== 'MEMBER' && (
              <div className="mt-3 flex flex-col items-start gap-1.5">
                <Link to="/recruiter/members" className="text-sm font-semibold text-primary hover:underline">
                  Xem thành viên →
                </Link>
                <Link to="/recruiter/join-requests" className="text-sm font-semibold text-primary hover:underline">
                  Xem yêu cầu tham gia →
                </Link>
              </div>
            )}
          </section>
          <section className="rounded-panel border border-line bg-surface p-5 text-sm shadow-panel">
            <p className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Hồ sơ của bạn</p>
            <p className="text-[13px] leading-5 text-muted">Họ tên, chức vụ và số điện thoại hiện với ứng viên khi bạn xử lý đơn.</p>
            <Link to="/recruiter/profile" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
              Sửa hồ sơ của tôi →
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
