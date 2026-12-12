import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';
import { StatCard } from '@/components/admin/StatCard';
import { BriefcaseIcon, BuildingIcon, InboxIcon, UserPlusIcon, UsersGroupIcon } from '@/components/admin/AdminIcons';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { useRecruiterProfile } from '@/hooks/useRecruiterProfile';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { recruiterDashboardApi, recruiterDashboardKeys } from '@/services/recruiterDashboardApi';
import type { ApplicationStatus } from '@/types/application';
import { APPLICATION_STATUS_META } from '@/utils/applicationFormat';
import { companyStatusMeta } from '@/utils/adminLabels';

const PIPELINE: ApplicationStatus[] = ['APPLIED', 'REVIEWING', 'INTERVIEWING', 'OFFERED', 'HIRED'];
const numberFormat = new Intl.NumberFormat('vi-VN');

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-panel border border-line bg-surface p-5 shadow-panel">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-ink-strong">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function NoCompanyOnboarding() {
  const myRequestsQuery = useQuery({
    queryKey: foundationKeys.myJoinRequests(),
    queryFn: foundationApi.getMyJoinRequests,
  });
  const pendingRequest = myRequestsQuery.data?.find((request) => request.status === 'PENDING');

  const options = [
    {
      to: '/recruiter/company',
      icon: BuildingIcon,
      title: 'Đăng ký công ty mới',
      description: 'Bạn là người đầu tiên của công ty trên EasyJob. Bạn sẽ là chủ sở hữu, hồ sơ chờ quản trị viên duyệt.',
      cta: 'Đăng ký công ty',
    },
    {
      to: '/recruiter/join',
      icon: UserPlusIcon,
      title: 'Tham gia công ty đã có',
      description: 'Công ty của bạn đã được xác minh. Tìm theo tên hoặc mã số thuế và gửi yêu cầu tham gia.',
      cta: 'Tìm công ty',
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Chào mừng đến EasyJob"
        description="Để đăng tin và nhận hồ sơ, tài khoản của bạn cần thuộc một công ty. Chọn một trong hai cách dưới đây."
      />
      {pendingRequest && (
        <Alert
          type="info"
          message={`Yêu cầu tham gia ${pendingRequest.company.name} đang chờ duyệt. Bạn sẽ nhận thông báo khi có kết quả.`}
        />
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {options.map((option) => {
          const Icon = option.icon;
          return (
            <Link
              key={option.to}
              to={option.to}
              className="group flex flex-col rounded-panel border border-line bg-surface p-6 shadow-panel transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-panel-hover"
            >
              <span className="flex size-12 items-center justify-center rounded-panel bg-primary-soft text-primary">
                <Icon className="size-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-ink-strong">{option.title}</h2>
              <p className="mt-1 flex-1 text-sm leading-6 text-muted">{option.description}</p>
              <span className="mt-5 text-sm font-semibold text-primary group-hover:underline">{option.cta} →</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export const RecruiterDashboard = () => {
  const { company, noCompany, query: profileQuery } = useRecruiterProfile();

  const dashboardQuery = useQuery({
    queryKey: recruiterDashboardKeys.all,
    queryFn: recruiterDashboardApi.get,
    enabled: company !== null,
    staleTime: 5 * 60_000,
  });

  if (profileQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-36 rounded-panel" />
          ))}
        </div>
      </div>
    );
  }

  if (noCompany) return <NoCompanyOnboarding />;
  if (profileQuery.error) return <Alert type="error" message={profileQuery.error.message} />;

  const data = dashboardQuery.data;
  const loading = dashboardQuery.isPending;
  const apps = data?.applicationsByStatus ?? {};
  const jobs = data?.jobsByStatus ?? {};
  const pipelineMax = Math.max(1, ...PIPELINE.map((status) => apps[status] ?? 0));
  const topJobs = [...(data?.jobs ?? [])].sort((a, b) => b.applicationCount - a.applicationCount);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Tổng quan"
        description="Số liệu tính trên các tin do chính bạn đăng, làm mới mỗi 5 phút."
        actions={
          <Link to="/recruiter/jobs/new">
            <Button>+ Đăng tin mới</Button>
          </Link>
        }
      />

      {dashboardQuery.error && <Alert type="error" message={dashboardQuery.error.message} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Tổng đơn ứng tuyển"
          value={numberFormat.format(data?.totalApplications ?? 0)}
          icon={UsersGroupIcon}
          tone="primary"
          to="/recruiter/applicants"
          loading={loading}
        />
        <StatCard
          label="Đơn chưa xem"
          value={numberFormat.format(apps.APPLIED ?? 0)}
          icon={InboxIcon}
          tone="warning"
          to="/recruiter/applicants"
          loading={loading}
          hint="Đơn ở trạng thái Đã ứng tuyển"
        />
        <StatCard
          label="Tin đang tuyển"
          value={numberFormat.format(jobs.PUBLISHED ?? 0)}
          icon={BriefcaseIcon}
          tone="info"
          to="/recruiter/jobs"
          loading={loading}
        />
        <StatCard
          label="Tin nháp và tạm dừng"
          value={numberFormat.format((jobs.DRAFT ?? 0) + (jobs.PAUSED ?? 0))}
          icon={BriefcaseIcon}
          tone="neutral"
          to="/recruiter/jobs"
          loading={loading}
          hint={`${jobs.DRAFT ?? 0} nháp · ${jobs.PAUSED ?? 0} tạm dừng`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Panel title="Phễu tuyển dụng">
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <div className="space-y-3">
                {PIPELINE.map((status, index) => {
                  const value = apps[status] ?? 0;
                  const previous = index === 0 ? null : apps[PIPELINE[index - 1]] ?? 0;
                  const rate = previous ? Math.round((value / previous) * 100) : null;
                  return (
                    <div key={status} className="grid grid-cols-[120px_1fr_auto] items-center gap-3 text-[13px]">
                      <span className="truncate text-ink">{APPLICATION_STATUS_META[status].label}</span>
                      <div className="h-7 overflow-hidden rounded-control bg-surface-muted">
                        <div
                          className="flex h-full items-center rounded-control bg-primary/85 px-2 text-xs font-semibold text-white tabular-nums"
                          style={{ width: `${Math.max((value / pipelineMax) * 100, value > 0 ? 8 : 0)}%` }}
                        >
                          {value > 0 ? value : ''}
                        </div>
                      </div>
                      <span className="w-14 text-right text-xs text-muted tabular-nums">
                        {rate === null ? '' : `${rate}%`}
                      </span>
                    </div>
                  );
                })}
                <div className="flex flex-wrap gap-4 border-t border-line pt-3 text-xs text-muted">
                  <span>
                    Từ chối: <span className="font-semibold text-danger tabular-nums">{apps.REJECTED ?? 0}</span>
                  </span>
                  <span>
                    Ứng viên rút đơn: <span className="font-semibold text-ink tabular-nums">{apps.WITHDRAWN ?? 0}</span>
                  </span>
                  <span className="ml-auto">% là tỉ lệ so với bước trước</span>
                </div>
              </div>
            )}
          </Panel>
        </div>

        <div className="lg:col-span-2">
          <Panel
            title="Công ty"
            action={
              <Link to="/recruiter/company" className="text-xs font-semibold text-primary hover:text-primary-strong">
                Hồ sơ công ty
              </Link>
            }
          >
            {company && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  {company.logoUrl ? (
                    <img src={company.logoUrl} alt="" className="size-12 shrink-0 rounded-panel object-contain" />
                  ) : (
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-panel bg-primary-soft text-lg font-bold text-primary uppercase">
                      {company.name.charAt(0)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink-strong">{company.name}</p>
                    <Badge variant={companyStatusMeta[company.status].tone}>{companyStatusMeta[company.status].label}</Badge>
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-[13px]">
                  <dt className="text-muted">Mã số thuế</dt>
                  <dd className="text-ink tabular-nums">{company.taxCode}</dd>
                  <dt className="text-muted">Ngành</dt>
                  <dd className="text-ink">{company.industry || '—'}</dd>
                  <dt className="text-muted">Quy mô</dt>
                  <dd className="text-ink">{company.sizeRange || '—'}</dd>
                </dl>
              </div>
            )}
          </Panel>
        </div>
      </div>

      <Panel
        title="Tin của tôi"
        action={
          <Link to="/recruiter/jobs" className="text-xs font-semibold text-primary hover:text-primary-strong">
            Quản lý tin
          </Link>
        }
      >
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : topJobs.length === 0 ? (
          <EmptyState
            title="Bạn chưa đăng tin nào"
            description="Đăng tin đầu tiên để bắt đầu nhận hồ sơ và gợi ý ứng viên từ AI."
            action={
              <Link to="/recruiter/jobs/new">
                <Button size="sm">+ Đăng tin mới</Button>
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {topJobs.map((job) => (
              <li key={job.jobId} className="flex flex-wrap items-center gap-3 py-2.5">
                <Link
                  to={`/recruiter/jobs/${job.jobId}/edit`}
                  className="min-w-0 flex-1 truncate text-sm font-medium text-ink hover:text-primary"
                >
                  {job.title}
                </Link>
                <JobStatusBadge status={job.status} />
                <span className="w-20 text-right text-sm tabular-nums">
                  <span className="font-semibold text-ink-strong">{job.applicationCount}</span>{' '}
                  <span className="text-xs text-muted">đơn</span>
                </span>
                <Link to={`/recruiter/applicants?jobId=${job.jobId}`}>
                  <Button size="sm" variant="ghost">
                    Xem ứng viên
                  </Button>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
};
