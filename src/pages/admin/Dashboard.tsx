import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { BarList, type BarListItem } from '@/components/admin/BarList';
import { StatCard } from '@/components/admin/StatCard';
import {
  ArrowUpRightIcon,
  BuildingCheckIcon,
  CpuIcon,
  FlagIcon,
  HistoryIcon,
  LayersIcon,
  SettingsIcon,
  TagIcon,
  UserCogIcon,
} from '@/components/admin/AdminIcons';
import { BriefcaseIcon } from '@/components/jobs/icons';
import { adminDashboardApi, adminDashboardKeys } from '@/services/adminDashboardApi';
import { companyStatusMeta, jobStatusLabel, userRoleLabel } from '@/utils/adminLabels';
import type { CompanyStatus } from '@/types/foundation';

const FIVE_MINUTES = 5 * 60_000;

const ROLE_ORDER = ['CANDIDATE', 'RECRUITER', 'ADMIN'] as const;
const ROLE_BAR: Record<string, string> = {
  CANDIDATE: 'bg-primary',
  RECRUITER: 'bg-[#1d6fd8]',
  ADMIN: 'bg-ink-strong',
};

const JOB_ORDER = ['PUBLISHED', 'DRAFT', 'PAUSED', 'EXPIRED', 'CLOSED'] as const;
const JOB_BAR: Record<string, string> = {
  PUBLISHED: 'bg-primary',
  DRAFT: 'bg-muted-light',
  PAUSED: 'bg-warning',
  EXPIRED: 'bg-danger/70',
  CLOSED: 'bg-ink-strong/60',
};

const COMPANY_ORDER: CompanyStatus[] = ['VERIFIED', 'PENDING', 'SUSPENDED', 'REJECTED'];
const COMPANY_BAR: Record<CompanyStatus, string> = {
  VERIFIED: 'bg-primary',
  PENDING: 'bg-warning',
  SUSPENDED: 'bg-muted',
  REJECTED: 'bg-danger',
};

const toItems = (
  counts: Record<string, number>,
  order: readonly string[],
  label: (key: string) => string,
  bar: Record<string, string>,
): BarListItem[] =>
  order.map((key) => ({ key, label: label(key), value: counts[key] ?? 0, barClass: bar[key] ?? 'bg-primary' }));

const sum = (counts: Record<string, number>): number =>
  Object.values(counts).reduce((total, value) => total + value, 0);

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

const QUICK_LINKS = [
  { to: '/admin/skills', label: 'Từ điển kỹ năng', icon: TagIcon },
  { to: '/admin/model-versions', label: 'Phiên bản mô hình', icon: LayersIcon },
  { to: '/admin/audit-logs', label: 'Nhật ký hoạt động', icon: HistoryIcon },
  { to: '/admin/settings', label: 'Cài đặt hệ thống', icon: SettingsIcon },
];

export const AdminDashboard = () => {
  const summaryQuery = useQuery({
    queryKey: adminDashboardKeys.all,
    queryFn: adminDashboardApi.get,
    staleTime: FIVE_MINUTES,
    refetchInterval: FIVE_MINUTES,
  });
  const summary = summaryQuery.data;
  const loading = summaryQuery.isPending;

  const pendingCompanies = summary?.companiesByStatus.PENDING ?? 0;
  const failedAiJobs = summary?.failedAiJobs ?? 0;
  const updatedAt = summaryQuery.dataUpdatedAt
    ? new Date(summaryQuery.dataUpdatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Bảng điều khiển"
        description={`Số liệu đếm trực tiếp, tự làm mới mỗi 5 phút${updatedAt ? ` · cập nhật lúc ${updatedAt}` : ''}.`}
        actions={
          <Button
            variant="outline"
            size="sm"
            isLoading={summaryQuery.isFetching && !loading}
            onClick={() => void summaryQuery.refetch()}
          >
            Làm mới
          </Button>
        }
      />

      {summaryQuery.error && <Alert type="error" message={summaryQuery.error.message} />}

      <section aria-labelledby="needs-action" className="space-y-3">
        <h2 id="needs-action" className="text-xs font-semibold tracking-[0.12em] text-muted uppercase">
          Cần xử lý
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Doanh nghiệp chờ duyệt"
            value={numberFormat.format(pendingCompanies)}
            icon={BuildingCheckIcon}
            tone="warning"
            to="/admin/companies"
            loading={loading}
          />
          <StatCard
            label="Báo cáo đang mở"
            value={numberFormat.format(summary?.openReports ?? 0)}
            icon={FlagIcon}
            tone="warning"
            to="/admin/reports"
            loading={loading}
          />
          <StatCard
            label="Tác vụ AI lỗi"
            value={numberFormat.format(failedAiJobs)}
            icon={CpuIcon}
            tone="danger"
            to="/admin/ai-jobs?status=FAILED"
            loading={loading}
            alert={failedAiJobs > 0}
            hint={failedAiJobs > 0 ? 'Mở để xem lỗi và thử lại' : 'Không có tác vụ lỗi'}
          />
        </div>
      </section>

      <section aria-labelledby="overview" className="space-y-3">
        <h2 id="overview" className="text-xs font-semibold tracking-[0.12em] text-muted uppercase">
          Tổng quan nền tảng
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Tổng người dùng"
            value={numberFormat.format(summary ? sum(summary.usersByRole) : 0)}
            icon={UserCogIcon}
            tone="neutral"
            loading={loading}
          />
          <StatCard
            label="Tin đang đăng"
            value={numberFormat.format(summary?.jobsByStatus.PUBLISHED ?? 0)}
            icon={BriefcaseIcon}
            tone="primary"
            loading={loading}
            hint={summary ? `Trên tổng ${numberFormat.format(sum(summary.jobsByStatus))} tin` : undefined}
          />
          <StatCard
            label="Đơn ứng tuyển 24 giờ qua"
            value={numberFormat.format(summary?.applicationsLast24Hours ?? 0)}
            icon={ArrowUpRightIcon}
            tone="info"
            loading={loading}
          />
          <StatCard
            label="Tổng đơn ứng tuyển"
            value={numberFormat.format(summary?.applicationsTotal ?? 0)}
            icon={HistoryIcon}
            tone="neutral"
            loading={loading}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Người dùng theo vai trò">
          {loading ? (
            <Skeleton className="h-28 w-full" />
          ) : (
            <BarList
              items={toItems(summary?.usersByRole ?? {}, ROLE_ORDER, (key) => userRoleLabel[key] ?? key, ROLE_BAR)}
            />
          )}
        </Panel>
        <Panel title="Tin tuyển dụng theo trạng thái">
          {loading ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <BarList
              items={toItems(summary?.jobsByStatus ?? {}, JOB_ORDER, (key) => jobStatusLabel[key] ?? key, JOB_BAR)}
            />
          )}
        </Panel>
        <Panel
          title="Doanh nghiệp theo trạng thái"
          action={
            <Link to="/admin/companies" className="text-xs font-semibold text-primary hover:text-primary-strong">
              Xem tất cả
            </Link>
          }
        >
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <BarList
              items={toItems(
                summary?.companiesByStatus ?? {},
                COMPANY_ORDER,
                (key) => companyStatusMeta[key as CompanyStatus].label,
                COMPANY_BAR,
              )}
            />
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-panel bg-linear-to-br from-brand-from to-brand-to p-5 text-white shadow-panel">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-white/75 uppercase">
            <LayersIcon className="size-4" /> Mô hình đối sánh đang chạy
          </div>
          {loading ? (
            <Skeleton className="mt-4 h-8 w-40 bg-white/20" />
          ) : summary?.activeMatchingModel ? (
            <>
              <p className="mt-3 text-xl font-bold">{summary.activeMatchingModel.modelName}</p>
              <p className="mt-0.5 text-sm text-white/80 tabular-nums">
                Phiên bản {summary.activeMatchingModel.version} · ID {summary.activeMatchingModel.id}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-white/85">Chưa có phiên bản nào ở trạng thái Đang dùng.</p>
          )}
          <Link
            to="/admin/model-versions"
            className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-white hover:underline"
          >
            Quản lý phiên bản <ArrowUpRightIcon className="size-4" />
          </Link>
        </section>

        <div className="lg:col-span-2">
          <Panel title="Truy cập nhanh">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-center gap-2.5 rounded-control border border-line px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
                  >
                    <Icon className="size-[18px] shrink-0 text-muted" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
};
