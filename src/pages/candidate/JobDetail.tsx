import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApplyJobModal } from '@/components/jobs/ApplyJobModal';
import { ReportModal } from '@/components/reports/ReportModal';
import { jobApi, jobKeys } from '@/services/jobApi';
import { useAuth } from '@/hooks/useAuth';
import { useSavedJobs } from '@/hooks/useSavedJobs';
import { useCompanyFollows } from '@/hooks/useCompanyFollows';
import { extractApiErrors } from '@/utils/validation';
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  ClockIcon,
  FlagIcon,
  HeartIcon,
  LocationIcon,
  MoneyIcon,
  UsersIcon,
  VerifiedIcon,
} from '@/components/jobs/icons';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORKPLACE_TYPE_LABELS,
  formatDate,
  formatExperience,
  formatRelativeDate,
  formatSalary,
} from '@/utils/jobFormat';

const splitLines = (value: string | null): string[] =>
  (value ?? '')
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);

function Section({ title, lead, items }: { title: string; lead?: string | null; items: string[] }) {
  if (items.length === 0 && !lead) return null;
  return (
    <section className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <h2 className="text-base font-bold text-ink-strong">{title}</h2>
      {lead && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink">{lead}</p>}
      {items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item} className="flex gap-2 text-sm leading-6 text-ink">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MetaItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[12px] text-muted">{label}</p>
        <p className="text-sm font-semibold text-ink-strong">{value}</p>
      </div>
    </div>
  );
}

function ApplyCard({ jobId, title }: { jobId: number; title: string }) {
  const { isAuthenticated, user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <Card padding="md" className="space-y-3">
        <h2 className="text-base font-bold text-ink-strong">Ứng tuyển vào vị trí này</h2>

        {!isAuthenticated && (
          <>
            <p className="text-sm text-muted">
              Bạn cần đăng nhập bằng tài khoản ứng viên để ứng tuyển.
            </p>
            <Link to="/login" className="block">
              <Button className="w-full rounded-full">Đăng nhập để ứng tuyển</Button>
            </Link>
          </>
        )}

        {isAuthenticated && user?.role !== 'CANDIDATE' && (
          <p className="text-sm text-muted">
            Chỉ tài khoản ứng viên mới có thể ứng tuyển vào vị trí này.
          </p>
        )}

        {isAuthenticated && user?.role === 'CANDIDATE' && (
          <>
            <Button className="w-full rounded-full" onClick={() => setModalOpen(true)}>
              Ứng tuyển ngay
            </Button>
            <p className="text-center text-[12px] text-muted">
              Chọn CV và gửi thư giới thiệu tới nhà tuyển dụng.
            </p>
          </>
        )}
      </Card>

      <ApplyJobModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        jobId={jobId}
        jobTitle={title}
      />
    </>
  );
}

export const JobDetailPage = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const numericId = Number(jobId);
  const { isAuthenticated, user } = useAuth();
  const { isSaved, toggleSave, isToggling } = useSavedJobs();
  const {
    isFollowing,
    toggleFollow,
    isPending: isFollowPending,
    error: followError,
  } = useCompanyFollows();
  const [reportTarget, setReportTarget] = useState<{
    type: 'JOB' | 'COMPANY';
    id: number;
    label: string;
  } | null>(null);

  const jobQuery = useQuery({
    queryKey: jobKeys.detail(numericId),
    queryFn: () => jobApi.getDetail(numericId),
    enabled: Number.isFinite(numericId),
    retry: false,
  });

  const job = jobQuery.data;

  if (!Number.isFinite(numericId)) {
    return (
      <div className="rounded-panel border border-dashed border-line bg-surface px-5 py-12 text-center">
        <p className="text-base font-semibold text-ink-strong">Không tìm thấy tin tuyển dụng</p>
        <p className="mt-1 text-sm text-muted">Đường dẫn không hợp lệ hoặc tin không còn tồn tại.</p>
        <Link to="/jobs" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            <ArrowLeftIcon className="size-4" />
            Quay lại danh sách việc làm
          </Button>
        </Link>
      </div>
    );
  }

  if (jobQuery.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-40 w-full rounded-hero" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-80 w-full rounded-panel" />
          <Skeleton className="h-56 w-full rounded-panel" />
        </div>
      </div>
    );
  }

  if (jobQuery.isError || !job) {
    return (
      <div className="rounded-panel border border-dashed border-line bg-surface px-5 py-12 text-center">
        <p className="text-base font-semibold text-ink-strong">Không tìm thấy tin tuyển dụng</p>
        <p className="mt-1 text-sm text-muted">Tin có thể đã đóng hoặc không còn tồn tại.</p>
        <Link to="/jobs" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            <ArrowLeftIcon className="size-4" />
            Quay lại danh sách việc làm
          </Button>
        </Link>
      </div>
    );
  }

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const saved = isSaved(job.id);
  const requirementLines = splitLines(job.requirements);
  const benefitLines = splitLines(job.benefits);
  const experienceValue = job.experienceLevel
    ? `${EXPERIENCE_LEVEL_LABELS[job.experienceLevel]} · ${formatExperience(job.minExperienceMonths)}`
    : formatExperience(job.minExperienceMonths);

  return (
    <div className="space-y-4">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" />
        Quay lại danh sách việc làm
      </Link>

      <Card padding="lg" className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <CompanyLogo name={job.company.name} logoUrl={job.company.logoUrl} />

          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold leading-7 text-ink-strong sm:text-2xl">{job.title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-sm font-medium text-muted">
                {job.company.name}
                <VerifiedIcon className="size-4 text-primary" aria-label="Công ty đã xác thực" />
              </span>
              {job.category && (
                <Link
                  to={`/jobs?category=${job.category.id}`}
                  className="text-[12px] font-semibold text-primary hover:underline"
                >
                  {job.category.name}
                </Link>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 font-semibold text-primary">
                <MoneyIcon className="size-4" />
                {salary}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 font-medium text-ink-strong">
                <LocationIcon className="size-4" />
                {job.location || 'Toàn quốc'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 font-medium text-ink-strong">
                <ClockIcon className="size-4" />
                {formatRelativeDate(job.publishedAt)}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 gap-2 self-start">
            {(!isAuthenticated || user?.role === 'CANDIDATE') && (
              <button
                type="button"
                onClick={() => toggleSave(job.id)}
                aria-pressed={saved}
                disabled={isToggling}
                className={`flex size-10 items-center justify-center rounded-full border transition-colors ${
                  saved
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-primary text-primary hover:bg-primary-soft'
                }`}
                aria-label={saved ? 'Bỏ lưu việc làm' : 'Lưu việc làm'}
              >
                <HeartIcon className="size-5" filled={saved} />
              </button>
            )}
            {isAuthenticated && (
              <button
                type="button"
                onClick={() =>
                  setReportTarget({ type: 'JOB', id: job.id, label: job.title })
                }
                className="flex size-10 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-warning/40 hover:bg-warning-soft hover:text-warning"
                aria-label="Báo cáo tin tuyển dụng"
              >
                <FlagIcon className="size-5" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetaItem
            icon={<BriefcaseIcon className="size-4" />}
            label="Hình thức"
            value={EMPLOYMENT_TYPE_LABELS[job.employmentType]}
          />
          <MetaItem
            icon={<UsersIcon className="size-4" />}
            label="Kinh nghiệm"
            value={experienceValue}
          />
          <MetaItem
            icon={<BuildingIcon className="size-4" />}
            label="Chế độ làm việc"
            value={WORKPLACE_TYPE_LABELS[job.workplaceType]}
          />
          <MetaItem
            icon={<CalendarIcon className="size-4" />}
            label="Hạn nộp hồ sơ"
            value={job.expiresAt ? formatDate(job.expiresAt) : 'Không quy định'}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <Card padding="lg" className="order-2 space-y-5 lg:order-none">
          <Section title="Mô tả công việc" lead={job.description} items={[]} />
          <Section title="Yêu cầu ứng viên" items={requirementLines} />
          <Section title="Quyền lợi" items={benefitLines} />

          {job.skills.length > 0 && (
            <section className="border-t border-line pt-5">
              <h2 className="text-base font-bold text-ink-strong">Kỹ năng liên quan</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <span
                    key={skill.skillId}
                    className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-[13px] font-medium text-ink-strong"
                  >
                    {skill.name}
                    {skill.isRequired && (
                      <span className="text-[11px] font-semibold text-primary">Bắt buộc</span>
                    )}
                  </span>
                ))}
              </div>
            </section>
          )}
        </Card>

        <div className="order-1 space-y-4 lg:order-none lg:sticky lg:top-20">
          <ApplyCard jobId={job.id} title={job.title} />

          <Card padding="md" className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-base font-bold text-ink-strong">Thông tin công ty</h2>
              {(!isAuthenticated || user?.role === 'CANDIDATE') && (
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0 rounded-full"
                  isLoading={isFollowPending}
                  onClick={() => toggleFollow(job.company.id)}
                >
                  {isFollowing(job.company.id) ? 'Đang theo dõi' : 'Theo dõi công ty'}
                </Button>
              )}
            </div>
            {followError && (
              <Alert type="error" message={extractApiErrors(followError).generalError ?? ''} />
            )}
            <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              {job.company.name}
              <VerifiedIcon className="size-4 text-primary" />
            </p>
            {job.company.industry && (
              <p className="text-[13px] text-muted">Lĩnh vực: {job.company.industry}</p>
            )}
            {job.company.sizeRange && (
              <p className="text-[13px] text-muted">Quy mô: {job.company.sizeRange}</p>
            )}
            {job.company.address && (
              <p className="text-[13px] text-muted">Địa chỉ: {job.company.address}</p>
            )}
            {job.company.website && (
              <a
                href={job.company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-[13px] font-semibold text-primary hover:underline"
              >
                {job.company.website}
              </a>
            )}
            {job.company.description && (
              <p className="whitespace-pre-line border-t border-line pt-2.5 text-[13px] leading-6 text-ink">
                {job.company.description}
              </p>
            )}
            <p className="text-[13px] text-muted">Số lượng tuyển: {job.openings} người</p>
            {job.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-line pt-2.5">
                {job.skills.slice(0, 6).map((skill) => (
                  <Badge key={skill.skillId} variant="neutral">
                    {skill.name}
                  </Badge>
                ))}
              </div>
            )}
            {isAuthenticated && (
              <button
                type="button"
                onClick={() =>
                  setReportTarget({
                    type: 'COMPANY',
                    id: job.company.id,
                    label: job.company.name,
                  })
                }
                className="text-[12px] font-medium text-muted hover:text-danger"
              >
                Báo cáo công ty
              </button>
            )}
          </Card>
        </div>
      </div>

      <ReportModal
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.type ?? 'JOB'}
        targetId={reportTarget?.id ?? 0}
        targetLabel={reportTarget?.label ?? ''}
      />
    </div>
  );
};
