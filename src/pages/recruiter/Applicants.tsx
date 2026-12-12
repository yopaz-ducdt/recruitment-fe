import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { ApplicationStatusBadge } from '@/components/applications/ApplicationStatusBadge';
import { MatchRadarChart } from '@/components/applications/MatchRadarChart';
import { ApplicationInterviewsModal } from '@/components/interviews/ApplicationInterviewsModal';
import { Pagination } from '@/components/jobs/Pagination';
import { applicationApi, applicationKeys } from '@/services/applicationApi';
import { recruiterJobApi, recruiterJobKeys } from '@/services/recruiterJobApi';
import {
  APPLICATION_STATUS_META,
  APPLICATION_STATUS_ORDER,
  MATCH_STATUS_META,
  NEXT_APPLICATION_STATUSES,
} from '@/utils/applicationFormat';
import { JOB_STATUS_META, formatDate, formatDateTime, toPercent } from '@/utils/jobFormat';
import { extractApiErrors } from '@/utils/validation';
import type { ApplicationStatus, RecruiterApplicationResponse } from '@/types/application';

const PAGE_SIZE = 10;

type StatusFilter = ApplicationStatus | 'ALL';
type Tab = 'applications' | 'matches';

const SCORE_FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'Tất cả điểm phù hợp' },
  { value: '0.5', label: 'Từ 50% trở lên' },
  { value: '0.7', label: 'Từ 70% trở lên' },
  { value: '0.85', label: 'Từ 85% trở lên' },
];

function MatchReasonPanel({
  matchedSkills,
  missingRequiredSkills,
  matchedCount,
  jobSkillCount,
}: {
  matchedSkills: string[];
  missingRequiredSkills: string[];
  matchedCount: number;
  jobSkillCount: number;
}) {
  return (
    <div className="space-y-2">
      {(matchedSkills.length > 0 || missingRequiredSkills.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {matchedSkills.map((skill) => (
            <span
              key={`matched-${skill}`}
              className="rounded-full bg-success-soft px-2.5 py-[3px] text-[11px] font-semibold text-primary"
            >
              ✓ {skill}
            </span>
          ))}
          {missingRequiredSkills.map((skill) => (
            <span
              key={`missing-${skill}`}
              className="rounded-full bg-warning-soft px-2.5 py-[3px] text-[11px] font-semibold text-warning"
            >
              Thiếu: {skill}
            </span>
          ))}
        </div>
      )}
      {jobSkillCount > 0 && (
        <p className="text-[11px] text-muted">
          Khớp {matchedCount}/{jobSkillCount} kỹ năng công việc yêu cầu.
        </p>
      )}
    </div>
  );
}

function ApplicationMatchModal({
  applicationId,
  onClose,
}: {
  applicationId: number | null;
  onClose: () => void;
}) {
  const matchQuery = useQuery({
    queryKey: applicationKeys.match(applicationId ?? 0),
    queryFn: () => applicationApi.getMatch(applicationId as number),
    enabled: applicationId !== null,
    retry: false,
  });

  const match = matchQuery.data;

  return (
    <Modal
      open={applicationId !== null}
      onClose={onClose}
      title="Báo cáo đối sánh AI"
      description="Điểm phù hợp được tính từ kỹ năng và nội dung CV so với tin tuyển dụng."
      size="lg"
      footer={
        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      }
    >
      {matchQuery.isPending ? (
        <div className="flex items-center gap-2 py-6 text-sm text-muted">
          <Spinner size="sm" /> Đang tải báo cáo đối sánh...
        </div>
      ) : matchQuery.error ? (
        <Alert type="error" message={matchQuery.error.message} />
      ) : match ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={MATCH_STATUS_META[match.status].variant}>
              {MATCH_STATUS_META[match.status].label}
            </Badge>
            {match.score !== null && (
              <span className="text-2xl font-bold text-primary tabular-nums">
                {toPercent(match.score)}%
              </span>
            )}
            {match.computedAt && (
              <span className="text-[12px] text-muted">
                Tính lúc {formatDateTime(match.computedAt)}
              </span>
            )}
          </div>

          {match.status === 'READY' ? (
            <>
              {match.summary && (
                <p className="rounded-panel bg-ai-soft p-3 text-[13px] leading-6 text-ink">
                  {match.summary}
                </p>
              )}

              {match.reason && (
                <>
                  <div className="grid gap-4 sm:grid-cols-[280px_minmax(0,1fr)] sm:items-center">
                    <MatchRadarChart
                      skillScore={match.reason.skillScore}
                      semanticScore={match.reason.semanticScore}
                      overallScore={match.score}
                      matchedCount={match.reason.matchedCount}
                      jobSkillCount={match.reason.jobSkillCount}
                    />
                    <div className="rounded-panel bg-ai-soft p-3 text-[12px] leading-5 text-ink">
                      <p className="font-semibold">Cách đọc biểu đồ</p>
                      <ul className="mt-1.5 space-y-1 text-muted">
                        <li>• Kỹ năng: mức đáp ứng kỹ năng tin tuyển dụng yêu cầu.</li>
                        <li>• Ngữ nghĩa: độ tương đồng giữa nội dung CV và mô tả công việc.</li>
                        <li>• Tổng hợp: điểm matching cuối cùng của đơn ứng tuyển.</li>
                        <li>• Độ phủ: số kỹ năng khớp trên tổng số kỹ năng của tin.</li>
                      </ul>
                    </div>
                  </div>
                  <MatchReasonPanel
                    matchedSkills={match.reason.matchedSkills}
                    missingRequiredSkills={match.reason.missingRequiredSkills}
                    matchedCount={match.reason.matchedCount}
                    jobSkillCount={match.reason.jobSkillCount}
                  />
                </>
              )}
            </>
          ) : (
            <Alert
              type="info"
              message={
                match.status === 'PENDING'
                  ? 'AI đang đối sánh CV với tin tuyển dụng. Kết quả sẽ có sau ít phút.'
                  : 'Chưa có dữ liệu đối sánh cho đơn ứng tuyển này.'
              }
            />
          )}
        </div>
      ) : null}
    </Modal>
  );
}

function StatusUpdater({
  applicationId,
  currentStatus,
  onSubmit,
  isPending,
}: {
  applicationId: number;
  currentStatus: ApplicationStatus;
  onSubmit: (status: ApplicationStatus, note: string) => void;
  isPending: boolean;
}) {
  const options = NEXT_APPLICATION_STATUSES[currentStatus];
  const [nextStatus, setNextStatus] = useState<ApplicationStatus>(options[0]);
  const [note, setNote] = useState('');

  if (options.length === 0) return null;

  return (
    <div className="mt-3 rounded-panel border border-line bg-surface-muted/50 p-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)_auto] sm:items-end">
        <Select
          label="Chuyển trạng thái"
          value={nextStatus}
          onChange={(event) => setNextStatus(event.target.value as ApplicationStatus)}
        >
          {options.map((status) => (
            <option key={status} value={status}>
              {APPLICATION_STATUS_META[status].label}
            </option>
          ))}
        </Select>
        <label className="grid gap-1.5 text-sm font-medium text-ink">
          Ghi chú cho ứng viên
          <input
            type="text"
            value={note}
            maxLength={2000}
            placeholder="Không bắt buộc"
            onChange={(event) => setNote(event.target.value)}
            className="h-10 w-full rounded-control border border-line bg-surface px-3.5 text-sm text-ink shadow-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </label>
        <Button
          size="md"
          isLoading={isPending}
          onClick={() => onSubmit(nextStatus, note.trim())}
        >
          Cập nhật
        </Button>
      </div>
      <p className="mt-1.5 text-[11px] text-muted">
        Đơn #{applicationId} · Chỉ chuyển theo đúng quy trình tuyển dụng.
      </p>
    </div>
  );
}

export function RecruiterApplicants() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const rawJobId = searchParams.get('jobId');
  const jobId = rawJobId && Number.isFinite(Number(rawJobId)) ? Number(rawJobId) : null;

  const [tab, setTab] = useState<Tab>('applications');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(0);
  const [minScore, setMinScore] = useState<number | null>(null);
  const [openMatchId, setOpenMatchId] = useState<number | null>(null);
  const [interviewApplication, setInterviewApplication] =
    useState<RecruiterApplicationResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const jobsQuery = useQuery({
    queryKey: recruiterJobKeys.list({ status: null, mine: false, page: 0, size: 50 }),
    queryFn: () =>
      recruiterJobApi.list({ status: null, mine: false, page: 0, size: 50 }),
    staleTime: 60_000,
  });

  const jobs = useMemo(() => jobsQuery.data?.items ?? [], [jobsQuery.data]);

  useEffect(() => {
    if (jobId !== null || jobs.length === 0) return;
    const params = new URLSearchParams(searchParams);
    params.set('jobId', String(jobs[0].id));
    setSearchParams(params, { replace: true });
  }, [jobId, jobs, searchParams, setSearchParams]);

  const applicationsQuery = useQuery({
    queryKey: applicationKeys.recruiterList(
      jobId ?? 0,
      status === 'ALL' ? null : status,
      page,
      PAGE_SIZE,
    ),
    queryFn: () =>
      applicationApi.listForJob(
        jobId as number,
        status === 'ALL' ? null : status,
        page,
        PAGE_SIZE,
      ),
    enabled: jobId !== null && tab === 'applications',
    placeholderData: (previous) => previous,
  });

  const matchesQuery = useQuery({
    queryKey: applicationKeys.matches(jobId ?? 0, minScore, page, PAGE_SIZE),
    queryFn: () =>
      applicationApi.listMatches(jobId as number, minScore, page, PAGE_SIZE),
    enabled: jobId !== null && tab === 'matches',
    placeholderData: (previous) => previous,
  });

  const changeStatus = useMutation({
    mutationFn: ({
      id,
      next,
      note,
    }: {
      id: number;
      next: ApplicationStatus;
      note: string;
    }) => applicationApi.changeStatus(id, { status: next, note }),
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: applicationKeys.recruiterLists() });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const openResume = useMutation({
    mutationFn: applicationApi.getResumeLink,
    onSuccess: ({ url }) => {
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const selectedJob = jobs.find((job) => job.id === jobId) ?? null;
  const applications = applicationsQuery.data?.items ?? [];
  const matches = matchesQuery.data?.items ?? [];

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Không gian nhà tuyển dụng
        </p>
        <h1 className="mt-2 text-[26px] font-bold leading-8 text-ink-strong sm:text-3xl">
          Ứng viên
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
          Xem hồ sơ ứng tuyển, cập nhật trạng thái và tìm ứng viên phù hợp bằng AI.
        </p>
      </header>

      {actionError && <Alert type="error" message={actionError} />}
      {jobsQuery.error && <Alert type="error" message={jobsQuery.error.message} />}

      <Card padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-md">
            <Select
              label="Tin tuyển dụng"
              value={jobId === null ? '' : String(jobId)}
              disabled={jobsQuery.isPending || jobs.length === 0}
              onChange={(event) => {
                const params = new URLSearchParams(searchParams);
                params.set('jobId', event.target.value);
                setSearchParams(params, { replace: true });
                setPage(0);
                setStatus('ALL');
              }}
            >
              {jobs.length === 0 && <option value="">Chưa có tin tuyển dụng</option>}
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} — {JOB_STATUS_META[job.status].label}
                </option>
              ))}
            </Select>
          </div>

          {selectedJob && (
            <p className="text-[12px] text-muted">
              {selectedJob.skillCount} kỹ năng · Cập nhật {formatDate(selectedJob.updatedAt)}
            </p>
          )}
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setTab('applications');
            setPage(0);
          }}
          className={`rounded-full border px-4 py-1.5 text-[13px] font-semibold transition-colors ${
            tab === 'applications'
              ? 'border-primary bg-primary-soft text-primary'
              : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
          }`}
        >
          Hồ sơ ứng tuyển
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('matches');
            setPage(0);
          }}
          className={`rounded-full border px-4 py-1.5 text-[13px] font-semibold transition-colors ${
            tab === 'matches'
              ? 'border-primary bg-primary-soft text-primary'
              : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
          }`}
        >
          Ứng viên phù hợp (AI)
        </button>
      </div>

      {jobId === null ? (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">Chưa có tin tuyển dụng</h2>
          <p className="mt-1 text-sm text-muted">
            Đăng tin tuyển dụng trước khi xem hồ sơ ứng viên.
          </p>
        </Card>
      ) : tab === 'applications' ? (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(['ALL', ...APPLICATION_STATUS_ORDER] as StatusFilter[]).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setStatus(value);
                  setPage(0);
                }}
                className={`shrink-0 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                  status === value
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
                }`}
              >
                {value === 'ALL' ? 'Tất cả' : APPLICATION_STATUS_META[value].label}
              </button>
            ))}
          </div>

          {applicationsQuery.isPending ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-40 w-full rounded-panel" />
              <Skeleton className="h-40 w-full rounded-panel" />
            </div>
          ) : applicationsQuery.error ? (
            <Alert type="error" message={applicationsQuery.error.message} />
          ) : applications.length === 0 ? (
            <Card className="py-12 text-center">
              <h2 className="text-base font-semibold text-ink-strong">Chưa có hồ sơ nào</h2>
              <p className="mt-1 text-sm text-muted">
                {status === 'ALL'
                  ? 'Tin này chưa nhận được hồ sơ ứng tuyển.'
                  : 'Không có hồ sơ ở trạng thái này.'}
              </p>
            </Card>
          ) : (
            <>
              <div className="space-y-3">
                {applications.map((application) => (
                  <Card key={application.id} padding="sm" className="space-y-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-bold text-ink-strong">
                            {application.candidate.fullName ||
                              application.candidate.email ||
                              'Ứng viên'}
                          </span>
                          <ApplicationStatusBadge status={application.status} />
                          {application.score !== null && (
                            <Badge variant="ai">
                              ⚡ {toPercent(application.score)}% phù hợp
                            </Badge>
                          )}
                          {application.matchStatus === 'PENDING' && (
                            <Badge variant="warning">Đang đối sánh</Badge>
                          )}
                        </div>
                        {application.candidate.headline && (
                          <p className="mt-1 text-[13px] text-ink">
                            {application.candidate.headline}
                          </p>
                        )}
                        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-muted">
                          <span>{application.candidate.email}</span>
                          {application.candidate.phone && (
                            <span>{application.candidate.phone}</span>
                          )}
                          <span>Nộp {formatDateTime(application.appliedAt)}</span>
                        </p>
                        <p className="mt-1 text-[12px] text-muted">
                          CV:{' '}
                          <span className="font-medium text-ink">
                            {application.resume?.originalFilename ?? 'Không còn CV đính kèm'}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full"
                          isLoading={openResume.isPending && openResume.variables === application.id}
                          onClick={() => openResume.mutate(application.id)}
                        >
                          Xem CV
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-full"
                          onClick={() => setInterviewApplication(application)}
                        >
                          Lịch phỏng vấn
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="rounded-full"
                          onClick={() => setOpenMatchId(application.id)}
                        >
                          Đối sánh AI
                        </Button>
                      </div>
                    </div>

                    {application.coverLetter && (
                      <p className="whitespace-pre-line rounded-panel bg-surface-muted/70 p-3 text-[13px] leading-6 text-ink">
                        {application.coverLetter}
                      </p>
                    )}

                    <StatusUpdater
                      key={`${application.id}-${application.status}`}
                      applicationId={application.id}
                      currentStatus={application.status}
                      isPending={
                        changeStatus.isPending &&
                        changeStatus.variables?.id === application.id
                      }
                      onSubmit={(next, note) => {
                        setActionError(null);
                        changeStatus.mutate({ id: application.id, next, note });
                      }}
                    />
                  </Card>
                ))}
              </div>

              <Pagination
                page={applicationsQuery.data?.page ?? 0}
                totalPages={applicationsQuery.data?.totalPages ?? 1}
                onChange={setPage}
              />
            </>
          )}
        </>
      ) : (
        <>
          <div className="w-full sm:max-w-xs">
            <Select
              label="Điểm phù hợp tối thiểu"
              value={minScore === null ? '' : String(minScore)}
              onChange={(event) => {
                setMinScore(event.target.value === '' ? null : Number(event.target.value));
                setPage(0);
              }}
            >
              {SCORE_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </Select>
          </div>

          {matchesQuery.isPending ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-32 w-full rounded-panel" />
              <Skeleton className="h-32 w-full rounded-panel" />
            </div>
          ) : matchesQuery.error ? (
            <Alert type="error" message={matchesQuery.error.message} />
          ) : matches.length === 0 ? (
            <Card className="py-12 text-center">
              <h2 className="text-base font-semibold text-ink-strong">
                Chưa tìm thấy ứng viên phù hợp
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                AI chỉ gợi ý các ứng viên cho phép nhà tuyển dụng tìm thấy hồ sơ. Hãy hạ mức điểm
                phù hợp hoặc chờ thêm dữ liệu đối sánh.
              </p>
            </Card>
          ) : (
            <>
              <div className="space-y-3">
                {matches.map((match) => (
                  <Card key={match.resumeId} padding="sm" className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-bold text-ink-strong">
                        {match.fullName || 'Ứng viên ẩn danh'}
                      </span>
                      <Badge variant="ai">⚡ {toPercent(match.score)}% phù hợp</Badge>
                      <Badge variant="neutral">Chưa ứng tuyển</Badge>
                    </div>
                    {match.headline && (
                      <p className="text-[13px] text-ink">{match.headline}</p>
                    )}
                    {match.summary && (
                      <p className="text-[12px] leading-5 text-muted">{match.summary}</p>
                    )}
                    {match.reason && (
                      <MatchReasonPanel
                        matchedSkills={match.reason.matchedSkills}
                        missingRequiredSkills={match.reason.missingRequiredSkills}
                        matchedCount={match.reason.matchedCount}
                        jobSkillCount={match.reason.jobSkillCount}
                      />
                    )}
                  </Card>
                ))}
              </div>

              <Pagination
                page={matchesQuery.data?.page ?? 0}
                totalPages={matchesQuery.data?.totalPages ?? 1}
                onChange={setPage}
              />
            </>
          )}
        </>
      )}

      <ApplicationMatchModal
        applicationId={openMatchId}
        onClose={() => setOpenMatchId(null)}
      />

      <ApplicationInterviewsModal
        open={interviewApplication !== null}
        application={interviewApplication}
        jobTitle={selectedJob?.title ?? ''}
        onClose={() => setInterviewApplication(null)}
      />
    </div>
  );
}
