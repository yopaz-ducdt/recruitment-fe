import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/Textarea';
import { ApplicationStatusBadge } from '@/components/applications/ApplicationStatusBadge';
import { MatchRadarChart } from '@/components/applications/MatchRadarChart';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { DetailDrawer, DetailField } from '@/components/admin/DetailDrawer';
import { EmptyState } from '@/components/admin/EmptyState';
import { SparkIcon } from '@/components/admin/AdminIcons';
import { StatusTabs, type StatusTab } from '@/components/admin/StatusTabs';
import { TablePagination } from '@/components/admin/TablePagination';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { ScoreBar, ScoreRing, SkillChips } from '@/components/recruiter/ScoreBar';
import { applicationApi, applicationKeys } from '@/services/applicationApi';
import { recruiterJobApi, recruiterJobKeys } from '@/services/recruiterJobApi';
import type { ApplicationStatus, RecruiterApplicationResponse } from '@/types/application';
import { APPLICATION_STATUS_META, NEXT_APPLICATION_STATUSES } from '@/utils/applicationFormat';
import { JOB_STATUS_META, formatDateTime } from '@/utils/jobFormat';
import { patchRecruiterApplicationStatus } from '@/utils/dashboardCounts';
import { extractApiErrors } from '@/utils/validation';

const PAGE_SIZE = 20;
const DEFAULT_MIN_SCORE = 20;

type Tab = 'applications' | 'matches';

const NEXT_STEP_LABEL: Partial<Record<ApplicationStatus, string>> = {
  REVIEWING: 'Bắt đầu xem xét',
  INTERVIEWING: 'Mời phỏng vấn',
  OFFERED: 'Gửi đề nghị nhận việc',
  HIRED: 'Xác nhận đã tuyển',
};

const PIPELINE: ApplicationStatus[] = ['APPLIED', 'REVIEWING', 'INTERVIEWING', 'OFFERED', 'HIRED'];

const displayName = (application: RecruiterApplicationResponse): string =>
  application.candidate.fullName || application.candidate.email || 'Ứng viên';

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary uppercase">
      {name.charAt(0)}
    </span>
  );
}

function PipelineSteps({ status }: { status: ApplicationStatus }) {
  const index = PIPELINE.indexOf(status);
  const terminal = status === 'REJECTED' || status === 'WITHDRAWN';
  return (
    <div>
      <ol className="flex items-center gap-1">
        {PIPELINE.map((step, stepIndex) => {
          const reached = !terminal && index >= stepIndex;
          return (
            <li key={step} className="flex flex-1 flex-col gap-1">
              <span className={`h-1.5 rounded-full ${reached ? 'bg-primary' : 'bg-surface-muted'}`} />
              <span className={`truncate text-[10px] ${reached ? 'font-semibold text-primary' : 'text-muted'}`}>
                {APPLICATION_STATUS_META[step].label}
              </span>
            </li>
          );
        })}
      </ol>
      {terminal && (
        <p className={`mt-2 text-xs font-semibold ${status === 'REJECTED' ? 'text-danger' : 'text-muted'}`}>
          {status === 'REJECTED' ? 'Đơn đã bị từ chối.' : 'Ứng viên đã rút đơn.'}
        </p>
      )}
    </div>
  );
}

function MatchSection({ applicationId }: { applicationId: number }) {
  const matchQuery = useQuery({
    queryKey: applicationKeys.match(applicationId),
    queryFn: () => applicationApi.getMatch(applicationId),
    retry: false,
  });
  const match = matchQuery.data;

  if (matchQuery.isPending) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted">
        <Spinner size="sm" /> Đang tải kết quả đối sánh...
      </div>
    );
  }
  if (matchQuery.error) return <Alert type="error" message={matchQuery.error.message} />;
  if (!match) return null;

  if (match.status !== 'READY' || match.score === null) {
    return (
      <p className="rounded-panel bg-surface-muted p-3 text-sm text-muted">
        {match.status === 'PENDING'
          ? 'AI đang đối sánh CV với tin, kết quả có sau ít phút.'
          : 'Không có điểm đối sánh: tin đã đóng, hết hạn hoặc công ty chưa được xác minh.'}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <ScoreRing score={match.score} size={64} />
        <div className="min-w-0">
          {match.summary && <p className="text-sm font-semibold text-ink-strong">{match.summary}</p>}
          {match.computedAt && <p className="text-xs text-muted">Tính lúc {formatDateTime(match.computedAt)}</p>}
        </div>
      </div>
      {match.reason && (
        <>
          <div className="flex justify-center rounded-panel bg-ai-soft py-2">
            <MatchRadarChart
              skillScore={match.reason.skillScore}
              semanticScore={match.reason.semanticScore}
              overallScore={match.score}
              matchedCount={match.reason.matchedCount}
              jobSkillCount={match.reason.jobSkillCount}
            />
          </div>
          <SkillChips matched={match.reason.matchedSkills} missing={match.reason.missingRequiredSkills} />
        </>
      )}
    </div>
  );
}

export function RecruiterApplicants() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const rawJobId = searchParams.get('jobId');
  const jobId = rawJobId && Number.isFinite(Number(rawJobId)) ? Number(rawJobId) : null;

  const [tab, setTab] = useState<Tab>('applications');
  const [status, setStatus] = useState<ApplicationStatus | null>(null);
  const [page, setPage] = useState(0);
  const [minScorePercent, setMinScorePercent] = useState(DEFAULT_MIN_SCORE);
  const [selected, setSelected] = useState<RecruiterApplicationResponse | null>(null);
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const jobsQuery = useQuery({
    queryKey: recruiterJobKeys.list({ status: null, mine: false, page: 0, size: 50 }),
    queryFn: () => recruiterJobApi.list({ status: null, mine: false, page: 0, size: 50 }),
    staleTime: 60_000,
  });
  const jobs = useMemo(() => (jobsQuery.data?.items ?? []).filter((job) => job.status !== 'DRAFT'), [jobsQuery.data]);

  useEffect(() => {
    if (jobId !== null || jobs.length === 0) return;
    const params = new URLSearchParams(searchParams);
    params.set('jobId', String(jobs[0].id));
    setSearchParams(params, { replace: true });
  }, [jobId, jobs, searchParams, setSearchParams]);

  const applicationsQuery = useQuery({
    queryKey: applicationKeys.recruiterList(jobId ?? 0, status, page, PAGE_SIZE),
    queryFn: () => applicationApi.listForJob(jobId as number, status, page, PAGE_SIZE),
    enabled: jobId !== null && tab === 'applications',
    placeholderData: (previous) => previous,
  });

  const minScore = minScorePercent / 100;
  const matchesQuery = useQuery({
    queryKey: applicationKeys.matches(jobId ?? 0, minScore, page, PAGE_SIZE),
    queryFn: () => applicationApi.listMatches(jobId as number, minScore, page, PAGE_SIZE),
    enabled: jobId !== null && tab === 'matches',
    placeholderData: (previous) => previous,
  });

  const changeStatus = useMutation({
    mutationFn: ({ id, next }: { id: number; from: ApplicationStatus; next: ApplicationStatus }) =>
      applicationApi.changeStatus(id, { status: next, note: note.trim() }),
    onSuccess: async (application, { from }) => {
      patchRecruiterApplicationStatus(queryClient, from, application.status);
      setActionError(null);
      setNote('');
      setSelected(application);
      setNotice(`${displayName(application)}: ${APPLICATION_STATUS_META[application.status].label}.`);
      await queryClient.invalidateQueries({ queryKey: applicationKeys.recruiterLists() });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError ?? 'Không đổi được trạng thái đơn.'),
  });

  const openResume = useMutation({
    mutationFn: applicationApi.getResumeLink,
    onSuccess: ({ url }) => window.open(url, '_blank', 'noopener,noreferrer'),
    onError: (error) => setActionError(extractApiErrors(error).generalError ?? 'Không mở được CV.'),
  });

  const selectJob = (value: string) => {
    const params = new URLSearchParams(searchParams);
    params.set('jobId', value);
    setSearchParams(params, { replace: true });
    setPage(0);
    setStatus(null);
    setSelected(null);
  };

  const openApplication = (application: RecruiterApplicationResponse) => {
    setSelected(application);
    setNote('');
    setActionError(null);
  };

  const selectedJob = jobs.find((job) => job.id === jobId) ?? null;
  const applicationsResult = applicationsQuery.data;
  const matchesResult = matchesQuery.data;

  const statusTabs: StatusTab<ApplicationStatus>[] = [
    { value: null, label: 'Tất cả' },
    ...(['APPLIED', 'REVIEWING', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED', 'WITHDRAWN'] as ApplicationStatus[]).map(
      (value) => ({ value, label: APPLICATION_STATUS_META[value].label }),
    ),
  ];

  const columns: DataTableColumn<RecruiterApplicationResponse>[] = [
    {
      key: 'candidate',
      header: 'Ứng viên',
      cell: (application) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={displayName(application)} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-strong">{displayName(application)}</p>
            <p className="truncate text-xs text-muted">{application.candidate.headline || application.candidate.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Điểm khớp AI',
      cell: (application) =>
        application.score !== null ? (
          <ScoreBar score={application.score} />
        ) : (
          <span className="text-xs text-muted">
            {application.matchStatus === 'PENDING' ? 'Đang tính…' : 'Không khả dụng'}
          </span>
        ),
    },
    {
      key: 'applied',
      header: 'Ngày nộp',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (application) => formatDateTime(application.appliedAt),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (application) => <ApplicationStatusBadge status={application.status} />,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Hành động</span>,
      className: 'text-right',
      cell: (application) => (
        <div className="flex justify-end gap-1" onClick={(event) => event.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            disabled={!application.resume}
            isLoading={openResume.isPending && openResume.variables === application.id}
            onClick={() => openResume.mutate(application.id)}
          >
            Xem CV
          </Button>
          <Button size="sm" variant="outline" onClick={() => openApplication(application)}>
            Chi tiết
          </Button>
        </div>
      ),
    },
  ];

  const nextSteps = selected ? NEXT_APPLICATION_STATUSES[selected.status] : [];
  const forward = nextSteps.find((step) => step !== 'REJECTED');
  const canReject = nextSteps.includes('REJECTED');

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Ứng viên"
        description="Xem đơn ứng tuyển theo từng tin, sắp theo điểm khớp AI, và tìm ứng viên tiềm năng chưa ứng tuyển."
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && !selected && <Alert type="error" message={actionError} />}
      {jobsQuery.error && <Alert type="error" message={jobsQuery.error.message} />}

      <section className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-4 shadow-panel md:flex-row md:items-center">
        <label className="grid min-w-0 flex-1 gap-1 text-xs font-medium text-muted">
          Tin tuyển dụng
          <select
            value={jobId === null ? '' : String(jobId)}
            disabled={jobsQuery.isPending || jobs.length === 0}
            onChange={(event) => selectJob(event.target.value)}
            className="h-10 w-full rounded-control border border-line bg-surface px-3 text-sm font-semibold text-ink-strong outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          >
            {jobs.length === 0 && <option value="">Chưa có tin đã đăng</option>}
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title} · {JOB_STATUS_META[job.status].label}
              </option>
            ))}
          </select>
        </label>
        {selectedJob && (
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted md:pt-4">
            <JobStatusBadge status={selectedJob.status} />
            <span className="tabular-nums">{selectedJob.skillCount} kỹ năng</span>
            <Link to={`/recruiter/jobs/${selectedJob.id}/edit`} className="font-semibold text-primary hover:underline">
              Xem tin
            </Link>
          </div>
        )}
      </section>

      {jobsQuery.isPending ? (
        <Skeleton className="h-64 w-full rounded-panel" />
      ) : jobId === null ? (
        <div className="rounded-panel border border-line bg-surface">
          <EmptyState
            title="Chưa có tin đã đăng"
            description="Đăng tin tuyển dụng để bắt đầu nhận hồ sơ."
            action={
              <Link to="/recruiter/jobs/new">
                <Button size="sm">+ Đăng tin mới</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="inline-flex rounded-control border border-line bg-surface p-1 shadow-panel">
            {(
              [
                { value: 'applications', label: 'Đã ứng tuyển', count: applicationsResult?.totalElements },
                { value: 'matches', label: 'Ứng viên tiềm năng (AI)' },
              ] as { value: Tab; label: string; count?: number }[]
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={tab === item.value}
                onClick={() => {
                  setTab(item.value);
                  setPage(0);
                }}
                className={`flex items-center gap-2 rounded-[3px] px-4 py-1.5 text-sm font-semibold transition-colors ${
                  tab === item.value ? 'bg-primary text-white' : 'text-muted hover:text-ink'
                }`}
              >
                {item.value === 'matches' && <SparkIcon className="size-4" />}
                {item.label}
                {item.count !== undefined && tab === 'applications' && (
                  <span className="rounded-full bg-white/20 px-1.5 text-xs tabular-nums">{item.count}</span>
                )}
              </button>
            ))}
          </div>

          {tab === 'applications' ? (
            <>
              <StatusTabs
                tabs={statusTabs}
                value={status}
                onChange={(next) => {
                  setStatus(next);
                  setPage(0);
                }}
              />
              <DataTable
                columns={columns}
                rows={applicationsResult?.items}
                rowKey={(application) => application.id}
                loading={applicationsQuery.isPending}
                error={applicationsQuery.error?.message ?? null}
                onRetry={() => void applicationsQuery.refetch()}
                onRowClick={openApplication}
                selectedKey={selected?.id ?? null}
                emptyTitle={status === null ? 'Tin này chưa có đơn ứng tuyển' : 'Không có đơn ở trạng thái này'}
                emptyDescription="Thử tab Ứng viên tiềm năng để xem ứng viên AI gợi ý."
                footer={
                  applicationsResult && (
                    <TablePagination
                      page={applicationsResult.page}
                      size={applicationsResult.size}
                      totalElements={applicationsResult.totalElements}
                      totalPages={applicationsResult.totalPages}
                      onChange={setPage}
                    />
                  )
                }
              />
            </>
          ) : (
            <div className="space-y-4">
              <section className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-4 shadow-panel md:flex-row md:items-center">
                <label className="flex flex-1 items-center gap-3 text-sm text-ink">
                  <span className="shrink-0 font-medium">Điểm tối thiểu</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={minScorePercent}
                    onChange={(event) => {
                      setMinScorePercent(Number(event.target.value));
                      setPage(0);
                    }}
                    className="w-full max-w-xs accent-primary"
                  />
                  <span className="w-12 font-bold text-primary tabular-nums">{minScorePercent}%</span>
                </label>
                <p className="text-xs leading-5 text-muted md:max-w-sm">
                  Chỉ hiện ứng viên đã bật "cho nhà tuyển dụng tìm thấy". Không có email, số điện thoại hay file CV.
                </p>
              </section>

              {matchesQuery.isPending ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Skeleton className="h-40 rounded-panel" />
                  <Skeleton className="h-40 rounded-panel" />
                </div>
              ) : matchesQuery.error ? (
                <Alert type="error" message={matchesQuery.error.message} />
              ) : !matchesResult || matchesResult.items.length === 0 ? (
                <div className="rounded-panel border border-line bg-surface">
                  <EmptyState
                    title="Chưa có ứng viên phù hợp"
                    description="Thử hạ điểm tối thiểu, hoặc bổ sung kỹ năng cho tin để AI đối sánh chính xác hơn."
                  />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {matchesResult.items.map((match) => (
                      <article
                        key={`${match.candidateId}-${match.resumeId}`}
                        className="flex gap-4 rounded-panel border border-line bg-surface p-5 shadow-panel"
                      >
                        <ScoreRing score={match.score} />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div>
                            <p className="truncate font-semibold text-ink-strong">{match.fullName || 'Ứng viên ẩn danh'}</p>
                            {match.headline && <p className="truncate text-[13px] text-muted">{match.headline}</p>}
                          </div>
                          {match.summary && <p className="text-[13px] text-ink">{match.summary}</p>}
                          {match.reason && (
                            <SkillChips matched={match.reason.matchedSkills} missing={match.reason.missingRequiredSkills} />
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="rounded-panel border border-line bg-surface px-4 py-3">
                    <TablePagination
                      page={matchesResult.page}
                      size={matchesResult.size}
                      totalElements={matchesResult.totalElements}
                      totalPages={matchesResult.totalPages}
                      onChange={setPage}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      <DetailDrawer
        open={selected !== null}
        onClose={() => !changeStatus.isPending && setSelected(null)}
        title={selected ? displayName(selected) : 'Đơn ứng tuyển'}
        subtitle={
          selected && (
            <span className="flex items-center gap-2">
              <ApplicationStatusBadge status={selected.status} />
              <span>Nộp {formatDateTime(selected.appliedAt)}</span>
            </span>
          )
        }
        footer={
          selected && nextSteps.length > 0 ? (
            <div className="space-y-3">
              {actionError && <p className="text-sm text-danger">{actionError}</p>}
              <Textarea
                label="Ghi chú gửi kèm (tùy chọn)"
                rows={2}
                maxLength={2000}
                value={note}
                placeholder="Ứng viên sẽ thấy ghi chú này trong lịch sử đơn."
                onChange={(event) => setNote(event.target.value)}
              />
              <div className="flex flex-wrap justify-end gap-2">
                {canReject && (
                  <Button
                    variant="outline"
                    className="border-danger/50 text-danger hover:bg-danger-soft"
                    isLoading={changeStatus.isPending && changeStatus.variables?.next === 'REJECTED'}
                    disabled={changeStatus.isPending}
                    onClick={() => changeStatus.mutate({ id: selected.id, from: selected.status, next: 'REJECTED' })}
                  >
                    Từ chối
                  </Button>
                )}
                {forward && (
                  <Button
                    isLoading={changeStatus.isPending && changeStatus.variables?.next === forward}
                    disabled={changeStatus.isPending}
                    onClick={() => changeStatus.mutate({ id: selected.id, from: selected.status, next: forward })}
                  >
                    {NEXT_STEP_LABEL[forward] ?? APPLICATION_STATUS_META[forward].label}
                  </Button>
                )}
              </div>
            </div>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-6">
            <PipelineSteps status={selected.status} />

            <section>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Liên hệ</h3>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DetailField label="Email" wide>
                  <a href={`mailto:${selected.candidate.email}`} className="text-primary hover:underline">
                    {selected.candidate.email}
                  </a>
                </DetailField>
                <DetailField label="Số điện thoại">{selected.candidate.phone || '—'}</DetailField>
                <DetailField label="Chức danh">{selected.candidate.headline || '—'}</DetailField>
              </dl>
              <Button
                className="mt-4"
                variant="outline"
                size="sm"
                disabled={!selected.resume}
                isLoading={openResume.isPending && openResume.variables === selected.id}
                onClick={() => openResume.mutate(selected.id)}
              >
                {selected.resume ? `Tải CV · ${selected.resume.originalFilename}` : 'Không còn CV đính kèm'}
              </Button>
            </section>

            {selected.coverLetter && (
              <section>
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Thư giới thiệu</h3>
                <p className="rounded-panel bg-surface-muted p-3 text-sm leading-6 whitespace-pre-line text-ink">
                  {selected.coverLetter}
                </p>
              </section>
            )}

            <section>
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted uppercase">
                <SparkIcon className="size-4 text-primary" /> Đối sánh AI
              </h3>
              <MatchSection applicationId={selected.id} />
            </section>

            {nextSteps.length === 0 && (
              <Badge variant="neutral">Đơn đã ở trạng thái cuối, không đổi được nữa.</Badge>
            )}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
