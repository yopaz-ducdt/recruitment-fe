import { useState, type ComponentType, type SVGProps } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApplyJobModal } from '@/components/jobs/ApplyJobModal';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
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
import { GraduationIcon, HourglassIcon, LayersStackIcon, ShieldIcon } from '@/components/candidate/CandidateIcons';
import { SectionTitle } from '@/components/candidate/SectionTitle';
import { ReportModal } from '@/components/reports/ReportModal';
import { useAuth } from '@/hooks/useAuth';
import { useCompanyFollows } from '@/hooks/useCompanyFollows';
import { useSavedJobs } from '@/hooks/useSavedJobs';
import { jobApi, jobKeys } from '@/services/jobApi';
import type { JobDetail, JobSearchFilters, JobSummary } from '@/types/job';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORKPLACE_TYPE_LABELS,
  formatDate,
  formatExperience,
  formatRelativeDate,
  formatSalary,
} from '@/utils/jobFormat';
import { extractApiErrors } from '@/utils/validation';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const DAY = 86_400_000;
const LONG_DESCRIPTION = 900;

const splitLines = (value: string | null): string[] =>
  (value ?? '')
    .split('\n')
    .map((line) => line.replace(/^[-•*+]\s*/, '').trim())
    .filter(Boolean);

const daysLeft = (iso: string | null): number | null =>
  iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / DAY)) : null;

function KeyFact({ icon: IconComponent, label, value }: { icon: Icon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-white">
        <IconComponent className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] text-muted">{label}</p>
        <p className="truncate text-sm font-semibold text-ink-strong">{value}</p>
      </div>
    </div>
  );
}

function InfoRow({ icon: IconComponent, label, value }: { icon: Icon; label: string; value: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <IconComponent className="size-[18px]" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] text-muted">{label}</p>
        <p className="text-sm font-semibold text-ink-strong">{value}</p>
      </div>
    </li>
  );
}

function TextBlock({ title, text, bullets }: { title: string; text?: string | null; bullets?: string[] }) {
  if (!text && (!bullets || bullets.length === 0)) return null;
  return (
    <section className="space-y-2">
      <h3 className="text-base font-bold text-ink-strong">{title}</h3>
      {text && <p className="text-sm leading-7 whitespace-pre-line text-ink">{text}</p>}
      {bullets && bullets.length > 0 && (
        <ul className="space-y-1.5">
          {bullets.map((item, index) => (
            <li key={`${index}-${item}`} className="flex gap-2.5 text-sm leading-7 text-ink">
              <span aria-hidden="true" className="mt-3 size-1.5 shrink-0 rounded-full bg-ink-strong" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RelatedJobs({ job }: { job: JobDetail }) {
  const filters: JobSearchFilters = {
    keyword: '',
    skills: [],
    location: null,
    employmentType: null,
    workplaceType: null,
    experienceLevel: null,
    salaryMin: null,
    salaryCurrency: 'VND',
    sort: 'NEWEST',
    categoryId: job.category?.id ?? null,
    page: 0,
    size: 6,
  };
  const relatedQuery = useQuery({
    queryKey: jobKeys.list(filters),
    queryFn: () => jobApi.search(filters),
    staleTime: 5 * 60_000,
  });
  const items: JobSummary[] = (relatedQuery.data?.items ?? []).filter((item) => item.id !== job.id).slice(0, 5);

  if (relatedQuery.isPending) return <Skeleton className="h-40 w-full rounded-panel" />;
  if (items.length === 0) return null;

  return (
    <section className="space-y-4 rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
      <SectionTitle id="related">Việc làm liên quan</SectionTitle>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to={`/jobs/${item.id}`}
              className="flex gap-4 rounded-panel border border-line p-3 transition-colors hover:border-primary hover:bg-primary-soft/40"
            >
              <CompanyLogo name={item.company.name} logoUrl={item.company.logoUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="line-clamp-2 text-[15px] font-semibold text-ink-strong">{item.title}</p>
                  <span className="shrink-0 text-sm font-semibold text-primary">
                    {formatSalary(item.salaryMin, item.salaryMax, item.salaryCurrency)}
                  </span>
                </div>
                <p className="truncate text-[13px] text-muted">{item.company.name}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-surface-muted px-2.5 py-1 text-ink-strong">{item.location || 'Toàn quốc'}</span>
                  <span className="text-muted">Đăng {formatRelativeDate(item.publishedAt)}</span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function NotFoundState({ message }: { message: string }) {
  return (
    <div className="rounded-panel border border-dashed border-line bg-surface px-5 py-14 text-center">
      <p className="text-base font-semibold text-ink-strong">Không tìm thấy tin tuyển dụng</p>
      <p className="mt-1 text-sm text-muted">{message}</p>
      <Link to="/jobs" className="mt-4 inline-block">
        <Button variant="outline" size="sm">
          <ArrowLeftIcon className="size-4" />
          Về trang việc làm
        </Button>
      </Link>
    </div>
  );
}

export const JobDetailPage = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const numericId = Number(jobId);
  const { isAuthenticated, user } = useAuth();
  const isCandidate = user?.role === 'CANDIDATE';
  const canAct = !isAuthenticated || isCandidate;
  const { isSaved, toggleSave, isToggling } = useSavedJobs();
  const { isFollowing, toggleFollow, isPending: isFollowPending, error: followError } = useCompanyFollows();
  const [applyOpen, setApplyOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ type: 'JOB' | 'COMPANY'; id: number; label: string } | null>(null);

  const jobQuery = useQuery({
    queryKey: jobKeys.detail(numericId),
    queryFn: () => jobApi.getDetail(numericId),
    enabled: Number.isFinite(numericId),
    retry: false,
  });
  const job = jobQuery.data;

  if (!Number.isFinite(numericId)) return <NotFoundState message="Đường dẫn không hợp lệ." />;

  if (jobQuery.isPending) {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]" aria-busy="true">
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-panel" />
          <Skeleton className="h-96 w-full rounded-panel" />
        </div>
        <Skeleton className="h-72 w-full rounded-panel" />
      </div>
    );
  }

  if (jobQuery.isError || !job) return <NotFoundState message="Tin có thể đã đóng, hết hạn hoặc không còn tồn tại." />;

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const saved = isSaved(job.id);
  const remaining = daysLeft(job.expiresAt);
  const required = job.skills.filter((skill) => skill.isRequired);
  const preferred = job.skills.filter((skill) => !skill.isRequired);
  const longDescription = job.description.length > LONG_DESCRIPTION;
  const description = longDescription && !expanded ? `${job.description.slice(0, LONG_DESCRIPTION).trimEnd()}…` : job.description;

  const applyButton = (full = false) =>
    !isAuthenticated ? (
      <Link to="/login" state={{ from: { pathname: `/jobs/${job.id}` } }} className={full ? 'flex-1' : ''}>
        <Button size="lg" className="w-full">
          Đăng nhập để ứng tuyển
        </Button>
      </Link>
    ) : isCandidate ? (
      <Button size="lg" className={full ? 'flex-1' : ''} onClick={() => setApplyOpen(true)}>
        Ứng tuyển ngay
      </Button>
    ) : null;

  const saveButton = canAct && (
    <Button
      size="lg"
      variant="outline"
      aria-pressed={saved}
      disabled={isToggling}
      onClick={() => toggleSave(job.id)}
      className={saved ? 'bg-primary-soft' : ''}
    >
      <HeartIcon className="size-5" filled={saved} />
      {saved ? 'Đã lưu' : 'Lưu tin'}
    </Button>
  );

  return (
    <div className="space-y-4 pb-20 lg:pb-0">
      <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
        <Link to="/jobs" className="hover:text-primary">
          Việc làm
        </Link>
        {job.category && (
          <>
            <span aria-hidden="true">/</span>
            <Link to={`/jobs?category=${job.category.id}`} className="hover:text-primary">
              {job.category.name}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink">Tuyển {job.title}</span>
      </nav>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <section className="space-y-5 rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
            <h1 className="text-xl leading-8 font-bold text-ink-strong sm:text-[22px]">{job.title}</h1>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <KeyFact icon={MoneyIcon} label="Mức lương" value={salary} />
              <KeyFact icon={LocationIcon} label="Địa điểm" value={job.location || 'Toàn quốc'} />
              <KeyFact
                icon={HourglassIcon}
                label="Kinh nghiệm"
                value={job.minExperienceMonths > 0 ? formatExperience(job.minExperienceMonths).replace(' kinh nghiệm', '') : 'Không yêu cầu'}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-control bg-surface-muted px-2.5 py-1.5 text-[13px] text-ink">
                <ClockIcon className="size-4 text-muted" />
                Hạn nộp hồ sơ: {job.expiresAt ? formatDate(job.expiresAt) : 'Không giới hạn'}
                {remaining !== null && <span className="text-muted">(Còn {remaining} ngày)</span>}
              </span>
              <span className="rounded-control bg-primary-soft px-2.5 py-1.5 text-[13px] font-medium text-primary">
                {WORKPLACE_TYPE_LABELS[job.workplaceType]}
              </span>
              <span className="rounded-control bg-surface-muted px-2.5 py-1.5 text-[13px] text-ink">
                {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
              </span>
            </div>

            {!canAct && (
              <Alert type="info" message="Chỉ tài khoản ứng viên mới ứng tuyển và lưu tin được." />
            )}
            {canAct && (
              <div className="hidden gap-3 sm:flex">
                {applyButton(true)}
                {saveButton}
              </div>
            )}
          </section>

          <div className="sticky top-16 z-10 -mx-1 rounded-panel border border-line bg-surface/95 px-2 shadow-panel backdrop-blur-sm">
            <nav aria-label="Mục trong tin" className="flex gap-1 overflow-x-auto text-sm font-semibold">
              {[
                { href: '#detail', label: 'Chi tiết tin tuyển dụng' },
                { href: '#company', label: 'Thông tin công ty' },
                { href: '#related', label: 'Việc làm liên quan' },
              ].map((tab, index) => (
                <a
                  key={tab.href}
                  href={tab.href}
                  className={`border-b-2 px-3 py-3 whitespace-nowrap transition-colors ${
                    index === 0 ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-primary'
                  }`}
                >
                  {tab.label}
                </a>
              ))}
            </nav>
          </div>

          <section className="space-y-6 rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
            <SectionTitle id="detail">Chi tiết tin tuyển dụng</SectionTitle>

            {job.skills.length > 0 && (
              <div className="space-y-3 rounded-panel bg-surface-muted/60 p-4">
                {required.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-28 shrink-0 text-[13px] text-muted">Kỹ năng bắt buộc</span>
                    {required.map((skill) => (
                      <span key={skill.skillId} className="rounded-full bg-surface px-3 py-1 text-[13px] font-semibold text-ink-strong">
                        {skill.name}
                      </span>
                    ))}
                  </div>
                )}
                {preferred.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-28 shrink-0 text-[13px] text-muted">Kỹ năng ưu tiên</span>
                    {preferred.map((skill) => (
                      <span key={skill.skillId} className="rounded-full bg-surface px-3 py-1 text-[13px] text-ink">
                        {skill.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <section className="space-y-2">
              <h3 className="text-base font-bold text-ink-strong">Mô tả công việc</h3>
              <p className="text-sm leading-7 whitespace-pre-line text-ink">{description}</p>
              {longDescription && (
                <button
                  type="button"
                  onClick={() => setExpanded((value) => !value)}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  {expanded ? 'Thu gọn' : 'Xem đầy đủ mô tả công việc'}
                </button>
              )}
            </section>
            <TextBlock title="Yêu cầu ứng viên" bullets={splitLines(job.requirements)} />
            <TextBlock title="Quyền lợi" bullets={splitLines(job.benefits)} />
            <TextBlock
              title="Địa điểm làm việc"
              bullets={[job.location || 'Toàn quốc', ...(job.company.address ? [`Trụ sở: ${job.company.address}`] : [])]}
            />
            <section className="space-y-2">
              <h3 className="text-base font-bold text-ink-strong">Cách thức ứng tuyển</h3>
              <p className="text-sm leading-7 text-ink">
                Bấm <span className="font-semibold">Ứng tuyển ngay</span>, chọn CV đã tải lên và gửi kèm thư giới thiệu nếu muốn.
                Theo dõi kết quả ở mục Việc đã ứng tuyển.
              </p>
              {job.expiresAt && (
                <p className="text-sm text-muted">Hạn nộp hồ sơ: {formatDate(job.expiresAt)}</p>
              )}
            </section>

            {canAct && <div className="flex gap-3 border-t border-line pt-5">{applyButton()}{saveButton}</div>}

            {isAuthenticated && (
              <div className="flex items-start gap-3 rounded-panel border border-warning/30 bg-warning-soft p-4 text-[13px] leading-6 text-ink">
                <FlagIcon className="mt-0.5 size-5 shrink-0 text-warning" />
                <p>
                  <span className="font-semibold">Báo cáo tin tuyển dụng:</span> nếu tin này sai lệch hoặc có dấu hiệu lừa đảo,{' '}
                  <button
                    type="button"
                    onClick={() => setReportTarget({ type: 'JOB', id: job.id, label: job.title })}
                    className="font-semibold text-warning underline-offset-2 hover:underline"
                  >
                    hãy phản ánh với chúng tôi
                  </button>
                  .
                </p>
              </div>
            )}
          </section>

          <RelatedJobs job={job} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <section id="company" className="scroll-mt-32 space-y-4 rounded-panel border border-line bg-surface p-5 shadow-panel">
            <div className="flex items-center gap-3">
              <CompanyLogo name={job.company.name} logoUrl={job.company.logoUrl} size="sm" />
              <p className="line-clamp-2 flex items-start gap-1 text-[15px] font-bold text-ink-strong">
                {job.company.name}
                <VerifiedIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-label="Công ty đã xác minh" />
              </p>
            </div>
            <ul className="space-y-2.5 text-[13px]">
              {[
                { icon: UsersIcon, label: 'Quy mô', value: job.company.sizeRange ? `${job.company.sizeRange} nhân viên` : null },
                { icon: LayersStackIcon, label: 'Lĩnh vực', value: job.company.industry },
                { icon: LocationIcon, label: 'Địa điểm', value: job.company.address },
              ]
                .filter((row) => row.value)
                .map((row) => {
                  const RowIcon = row.icon;
                  return (
                    <li key={row.label} className="flex gap-2.5">
                      <RowIcon className="mt-0.5 size-4 shrink-0 text-muted" />
                      <span className="w-16 shrink-0 text-muted">{row.label}:</span>
                      <span className="min-w-0 font-medium text-ink">{row.value}</span>
                    </li>
                  );
                })}
            </ul>
            {job.company.description && (
              <p className="line-clamp-4 border-t border-line pt-3 text-[13px] leading-6 text-ink">{job.company.description}</p>
            )}
            {followError && <Alert type="error" message={extractApiErrors(followError).generalError ?? ''} />}
            <div className="flex flex-col gap-2">
              {canAct && (
                <Button variant="outline" isLoading={isFollowPending} onClick={() => toggleFollow(job.company.id)}>
                  {isFollowing(job.company.id) ? 'Đang theo dõi công ty' : '+ Theo dõi công ty'}
                </Button>
              )}
              {job.company.website && (
                <a
                  href={job.company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-center text-[13px] font-semibold text-primary hover:underline"
                >
                  Website công ty ↗
                </a>
              )}
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => setReportTarget({ type: 'COMPANY', id: job.company.id, label: job.company.name })}
                  className="text-xs text-muted hover:text-danger"
                >
                  Báo cáo công ty
                </button>
              )}
            </div>
          </section>

          <section className="space-y-4 rounded-panel border border-line bg-surface p-5 shadow-panel">
            <h2 className="text-base font-bold text-ink-strong">Thông tin chung</h2>
            <ul className="space-y-3.5">
              <InfoRow
                icon={GraduationIcon}
                label="Cấp bậc"
                value={job.experienceLevel ? EXPERIENCE_LEVEL_LABELS[job.experienceLevel] : 'Không yêu cầu'}
              />
              <InfoRow icon={HourglassIcon} label="Kinh nghiệm" value={formatExperience(job.minExperienceMonths)} />
              <InfoRow icon={UsersIcon} label="Số lượng tuyển" value={`${job.openings} người`} />
              <InfoRow icon={BuildingIcon} label="Hình thức làm việc" value={WORKPLACE_TYPE_LABELS[job.workplaceType]} />
              <InfoRow icon={BriefcaseIcon} label="Loại hình làm việc" value={EMPLOYMENT_TYPE_LABELS[job.employmentType]} />
              <InfoRow icon={CalendarIcon} label="Ngày đăng" value={formatDate(job.publishedAt)} />
            </ul>
          </section>

          {job.category && (
            <section className="space-y-3 rounded-panel border border-line bg-surface p-5 shadow-panel">
              <h2 className="text-sm font-bold tracking-wide text-ink-strong uppercase">Danh mục nghề liên quan</h2>
              <Link
                to={`/jobs?category=${job.category.id}`}
                className="inline-block rounded-full border border-line px-3 py-1 text-[13px] text-ink transition-colors hover:border-primary hover:text-primary"
              >
                {job.category.name}
              </Link>
            </section>
          )}

          <section className="space-y-3 rounded-panel border border-line bg-surface p-5 shadow-panel">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink-strong">
              <ShieldIcon className="size-5 text-primary" /> Bí kíp tìm việc an toàn
            </h2>
            <ul className="space-y-2 text-[13px] leading-5 text-ink">
              {[
                'Không chuyển tiền, đặt cọc hay mua sản phẩm để được nhận việc.',
                'Kiểm tra thông tin công ty trước khi đi phỏng vấn.',
                'Cẩn trọng với lời mời lương cao bất thường, việc nhẹ.',
              ].map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {canAct && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t border-line bg-surface p-3 sm:hidden">
          {applyButton(true)}
          {saveButton}
        </div>
      )}

      {isCandidate && (
        <ApplyJobModal open={applyOpen} onClose={() => setApplyOpen(false)} jobId={job.id} jobTitle={job.title} />
      )}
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

