import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Pagination } from '@/components/jobs/Pagination';
import { recruiterJobApi, recruiterJobKeys } from '@/services/recruiterJobApi';
import {
  EMPLOYMENT_TYPE_LABELS,
  JOB_STATUS_META,
  WORKPLACE_TYPE_LABELS,
  formatDate,
  formatDateTime,
} from '@/utils/jobFormat';
import { extractApiErrors } from '@/utils/validation';
import type { JobStatus, JobStatusAction, RecruiterJobSummary } from '@/types/job';

const PAGE_SIZE = 10;

type StatusFilter = JobStatus | 'ALL';

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PUBLISHED', label: 'Đang tuyển' },
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'PAUSED', label: 'Tạm dừng' },
  { value: 'CLOSED', label: 'Đã đóng' },
  { value: 'EXPIRED', label: 'Hết hạn' },
];

function actionsFor(status: JobStatus): JobStatusAction[] {
  switch (status) {
    case 'DRAFT':
      return ['PUBLISH'];
    case 'PUBLISHED':
      return ['PAUSE', 'CLOSE'];
    case 'PAUSED':
    case 'EXPIRED':
      return ['PUBLISH', 'CLOSE'];
    case 'CLOSED':
      return [];
    default:
      return [];
  }
}

const ACTION_LABEL: Record<JobStatusAction, string> = {
  PUBLISH: 'Đăng tin',
  PAUSE: 'Tạm dừng',
  CLOSE: 'Đóng tin',
};

function JobRow({
  job,
  onAction,
  pendingAction,
  onRequestClose,
  confirmClose,
}: {
  job: RecruiterJobSummary;
  onAction: (action: JobStatusAction) => void;
  pendingAction: JobStatusAction | null;
  onRequestClose: () => void;
  confirmClose: boolean;
}) {
  const editable = job.status === 'DRAFT' || job.status === 'PAUSED';
  const actions = actionsFor(job.status);

  return (
    <Card padding="sm" className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/recruiter/jobs/${job.id}/edit`}
              className="text-[15px] font-bold text-ink-strong hover:text-primary"
            >
              {job.title}
            </Link>
            <JobStatusBadge status={job.status} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
            <span>{EMPLOYMENT_TYPE_LABELS[job.employmentType]}</span>
            <span>{WORKPLACE_TYPE_LABELS[job.workplaceType]}</span>
            <span>{job.location || 'Chưa cập nhật địa điểm'}</span>
            <span>{job.skillCount} kỹ năng</span>
          </p>
          <p className="mt-1 text-[12px] text-muted">
            Tạo bởi {job.createdBy.fullName ?? '—'} · Cập nhật {formatDateTime(job.updatedAt)}
          </p>
          {job.expiresAt && (
            <p className="text-[12px] text-muted">Hạn đăng: {formatDate(job.expiresAt)}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {editable && (
            <Link to={`/recruiter/jobs/${job.id}/edit`}>
              <Button variant="outline" size="sm" className="rounded-full">
                Sửa tin
              </Button>
            </Link>
          )}
          <Link to={`/recruiter/applicants?jobId=${job.id}`}>
            <Button variant="ghost" size="sm" className="rounded-full">
              Ứng viên
            </Button>
          </Link>
          {actions.map((action) => (
            <Button
              key={action}
              variant={action === 'CLOSE' ? 'ghost' : action === 'PUBLISH' ? 'primary' : 'outline'}
              size="sm"
              className={`rounded-full ${action === 'CLOSE' ? 'text-danger hover:bg-danger-soft' : ''}`}
              isLoading={pendingAction === action}
              onClick={() => {
                if (action === 'CLOSE') {
                  onRequestClose();
                  return;
                }
                onAction(action);
              }}
            >
              {ACTION_LABEL[action]}
            </Button>
          ))}
        </div>
      </div>

      {confirmClose && (
        <div className="rounded-panel border border-danger/30 bg-danger-soft p-3">
          <p className="text-[13px] font-medium text-danger">
            Đóng tin tuyển dụng “{job.title}”? Trạng thái đã đóng là trạng thái cuối cùng và không
            thể mở lại.
          </p>
          <div className="mt-2 flex gap-2">
            <Button
              variant="danger"
              size="sm"
              isLoading={pendingAction === 'CLOSE'}
              onClick={() => onAction('CLOSE')}
            >
              Xác nhận đóng
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export function RecruiterJobs() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(0);
  const [confirmCloseId, setConfirmCloseId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const jobsQuery = useQuery({
    queryKey: recruiterJobKeys.list({
      status: status === 'ALL' ? null : status,
      mine: false,
      page,
      size: PAGE_SIZE,
    }),
    queryFn: () =>
      recruiterJobApi.list({
        status: status === 'ALL' ? null : status,
        mine: false,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: (previous) => previous,
  });

  const changeStatus = useMutation({
    mutationFn: ({ id, action }: { id: number; action: JobStatusAction }) =>
      recruiterJobApi.changeStatus(id, { action }),
    onSuccess: async (job, variables) => {
      setActionError(null);
      setNotice(
        `${ACTION_LABEL[variables.action]} thành công: ${job.title}.`,
      );
      setConfirmCloseId(null);
      await queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all });
    },
    onError: (error) => {
      setNotice(null);
      setActionError(extractApiErrors(error).generalError);
    },
  });

  const jobs = jobsQuery.data?.items ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Không gian nhà tuyển dụng
          </p>
          <h1 className="mt-2 text-[26px] font-bold leading-8 text-ink-strong sm:text-3xl">
            Tin tuyển dụng
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Tạo, chỉnh sửa và theo dõi trạng thái các tin tuyển dụng của công ty.
          </p>
        </div>
        <Link to="/recruiter/jobs/new">
          <Button className="rounded-full">+ Đăng tin mới</Button>
        </Link>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatus(tab.value);
              setPage(0);
              setConfirmCloseId(null);
            }}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              status === tab.value
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {jobsQuery.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-32 w-full rounded-panel" />
          <Skeleton className="h-32 w-full rounded-panel" />
          <Skeleton className="h-32 w-full rounded-panel" />
        </div>
      ) : jobsQuery.error ? (
        <Alert type="error" message={jobsQuery.error.message} />
      ) : jobs.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">Chưa có tin tuyển dụng nào</h2>
          <p className="mt-1 text-sm text-muted">
            {status === 'ALL'
              ? 'Đăng tin đầu tiên để bắt đầu nhận hồ sơ ứng viên.'
              : `Không có tin nào ở trạng thái ${JOB_STATUS_META[status].label.toLowerCase()}.`}
          </p>
          <Link to="/recruiter/jobs/new" className="mt-4 inline-block">
            <Button size="sm">+ Đăng tin mới</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {jobs.map((job) => {
              const pending = changeStatus.isPending && changeStatus.variables?.id === job.id;
              return (
                <JobRow
                  key={job.id}
                  job={job}
                  pendingAction={pending ? (changeStatus.variables?.action ?? null) : null}
                  confirmClose={confirmCloseId === job.id}
                  onRequestClose={() => setConfirmCloseId(job.id)}
                  onAction={(action) => {
                    setActionError(null);
                    setNotice(null);
                    changeStatus.mutate({ id: job.id, action });
                  }}
                />
              );
            })}
          </div>
          <Pagination
            page={jobsQuery.data?.page ?? 0}
            totalPages={jobsQuery.data?.totalPages ?? 1}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
