import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { StatusTabs, type StatusTab } from '@/components/admin/StatusTabs';
import { TablePagination } from '@/components/admin/TablePagination';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { PublishJobModal } from '@/components/recruiter/PublishJobModal';
import { recruiterJobApi, recruiterJobKeys } from '@/services/recruiterJobApi';
import type { JobStatus, JobStatusAction, RecruiterJobSummary } from '@/types/job';
import { EMPLOYMENT_TYPE_LABELS, WORKPLACE_TYPE_LABELS, formatDate } from '@/utils/jobFormat';
import { patchRecruiterJobStatus } from '@/utils/dashboardCounts';
import { extractApiErrors } from '@/utils/validation';

const PAGE_SIZE = 20;
const THREE_DAYS = 3 * 86_400_000;

/** Mirrors ensureTransition in RecruiterJobService. */
const actionsFor = (status: JobStatus): JobStatusAction[] => {
  switch (status) {
    case 'DRAFT':
      return ['PUBLISH'];
    case 'PUBLISHED':
      return ['PAUSE', 'CLOSE'];
    case 'PAUSED':
    case 'EXPIRED':
      return ['PUBLISH', 'CLOSE'];
    default:
      return [];
  }
};

const ACTION_LABEL: Record<JobStatusAction, string> = { PUBLISH: 'Đăng tin', PAUSE: 'Tạm dừng', CLOSE: 'Đóng tin' };
const ACTION_DONE: Record<JobStatusAction, string> = { PUBLISH: 'Đã đăng', PAUSE: 'Đã tạm dừng', CLOSE: 'Đã đóng' };

const isEditable = (status: JobStatus): boolean => status === 'DRAFT' || status === 'PAUSED';

export function RecruiterJobs() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(0);
  const [publishing, setPublishing] = useState<RecruiterJobSummary | null>(null);
  const [closing, setClosing] = useState<RecruiterJobSummary | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = { status, mine, page, size: PAGE_SIZE };
  const jobsQuery = useQuery({
    queryKey: recruiterJobKeys.list(query),
    queryFn: () => recruiterJobApi.list(query),
    placeholderData: (previous) => previous,
  });

  const changeStatus = useMutation({
    mutationFn: ({
      id,
      action,
      expiresAt,
    }: {
      id: number;
      from: JobStatus;
      action: JobStatusAction;
      expiresAt?: string | null;
    }) =>
      recruiterJobApi.changeStatus(id, { action, expiresAt }),
    onSuccess: async (job, variables) => {
      setActionError(null);
      setPublishing(null);
      setClosing(null);
      setNotice(`${ACTION_DONE[variables.action]} "${job.title}".`);
      patchRecruiterJobStatus(queryClient, job, variables.from);
      await queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all });
    },
    onError: (error) => {
      setNotice(null);
      const message = extractApiErrors(error).generalError ?? 'Không đổi được trạng thái tin.';
      if (!publishing) setClosing(null);
      setActionError(message);
    },
  });

  const runAction = (job: RecruiterJobSummary, action: JobStatusAction) => {
    setActionError(null);
    setNotice(null);
    changeStatus.reset();
    if (action === 'PUBLISH') setPublishing(job);
    else if (action === 'CLOSE') setClosing(job);
    else changeStatus.mutate({ id: job.id, from: job.status, action });
  };

  const tabs: StatusTab<JobStatus>[] = [
    { value: null, label: 'Tất cả' },
    { value: 'PUBLISHED', label: 'Đang tuyển' },
    { value: 'DRAFT', label: 'Bản nháp' },
    { value: 'PAUSED', label: 'Tạm dừng' },
    { value: 'EXPIRED', label: 'Hết hạn' },
    { value: 'CLOSED', label: 'Đã đóng' },
  ];

  const columns: DataTableColumn<RecruiterJobSummary>[] = [
    {
      key: 'title',
      header: 'Tin tuyển dụng',
      className: 'max-w-sm',
      cell: (job) => (
        <div className="min-w-0">
          <Link
            to={`/recruiter/jobs/${job.id}/edit`}
            className="block truncate font-semibold text-ink-strong hover:text-primary"
          >
            {job.title}
          </Link>
          <p className="truncate text-xs text-muted">
            {EMPLOYMENT_TYPE_LABELS[job.employmentType]} · {WORKPLACE_TYPE_LABELS[job.workplaceType]} ·{' '}
            {job.location || 'Chưa có địa điểm'}
          </p>
        </div>
      ),
    },
    { key: 'status', header: 'Trạng thái', cell: (job) => <JobStatusBadge status={job.status} /> },
    {
      key: 'skills',
      header: 'Kỹ năng',
      headerClassName: 'text-right',
      className: 'text-right tabular-nums',
      cell: (job) =>
        job.skillCount === 0 ? <span className="text-xs font-semibold text-warning">Chưa có</span> : job.skillCount,
    },
    {
      key: 'creator',
      header: 'Người đăng',
      className: 'whitespace-nowrap text-muted',
      cell: (job) => job.createdBy.fullName ?? '—',
    },
    {
      key: 'published',
      header: 'Ngày đăng',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (job) => (job.publishedAt ? formatDate(job.publishedAt) : '—'),
    },
    {
      key: 'expires',
      header: 'Hạn nộp',
      className: 'whitespace-nowrap tabular-nums',
      cell: (job) => {
        if (!job.expiresAt) return <span className="text-muted">—</span>;
        const soon =
          job.status === 'PUBLISHED' && new Date(job.expiresAt).getTime() - Date.now() < THREE_DAYS;
        return <span className={soon ? 'font-semibold text-danger' : 'text-muted'}>{formatDate(job.expiresAt)}</span>;
      },
    },
    {
      key: 'actions',
      header: <span className="sr-only">Hành động</span>,
      className: 'text-right',
      cell: (job) => {
        const pending = changeStatus.isPending && changeStatus.variables?.id === job.id;
        return (
          <div className="flex justify-end gap-1">
            {job.status !== 'DRAFT' && (
              <Link to={`/recruiter/applicants?jobId=${job.id}`}>
                <Button size="sm" variant="ghost">
                  Ứng viên
                </Button>
              </Link>
            )}
            {isEditable(job.status) && (
              <Link to={`/recruiter/jobs/${job.id}/edit`}>
                <Button size="sm" variant="ghost">
                  Sửa
                </Button>
              </Link>
            )}
            {actionsFor(job.status).map((action) => (
              <Button
                key={action}
                size="sm"
                variant={action === 'PUBLISH' ? 'primary' : 'ghost'}
                className={action === 'CLOSE' ? 'text-danger hover:bg-danger-soft hover:text-danger' : ''}
                isLoading={pending && changeStatus.variables?.action === action}
                onClick={() => runAction(job, action)}
              >
                {job.status === 'DRAFT' || action !== 'PUBLISH' ? ACTION_LABEL[action] : 'Đăng lại'}
              </Button>
            ))}
          </div>
        );
      },
    },
  ];

  const result = jobsQuery.data;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Tin tuyển dụng"
        description="Tạo, sửa và theo dõi tin của công ty. Chỉ sửa được tin nháp hoặc đang tạm dừng; muốn sửa tin đang tuyển thì tạm dừng trước."
        actions={
          <Link to="/recruiter/jobs/new">
            <Button>+ Đăng tin mới</Button>
          </Link>
        }
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && !publishing && <Alert type="error" message={actionError} />}

      <StatusTabs
        tabs={tabs}
        value={status}
        onChange={(next) => {
          setStatus(next);
          setPage(0);
        }}
      />

      <DataTable
        columns={columns}
        rows={result?.items}
        rowKey={(job) => job.id}
        loading={jobsQuery.isPending}
        error={jobsQuery.error?.message ?? null}
        onRetry={() => void jobsQuery.refetch()}
        emptyTitle={status === null ? 'Chưa có tin tuyển dụng nào' : 'Không có tin ở trạng thái này'}
        emptyDescription="Đăng tin đầu tiên để bắt đầu nhận hồ sơ."
        toolbar={
          <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-ink">
            <span className="relative inline-flex">
              <input
                type="checkbox"
                checked={mine}
                onChange={(event) => {
                  setMine(event.target.checked);
                  setPage(0);
                }}
                className="peer sr-only"
              />
              <span className="h-5 w-9 rounded-full bg-line transition-colors peer-checked:bg-primary peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20" />
              <span className="absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4" />
            </span>
            Chỉ tin do tôi đăng
          </label>
        }
        footer={
          result && (
            <TablePagination
              page={result.page}
              size={result.size}
              totalElements={result.totalElements}
              totalPages={result.totalPages}
              onChange={setPage}
            />
          )
        }
      />

      {publishing && (
        <PublishJobModal
          open
          title={publishing.title}
          isPending={changeStatus.isPending}
          error={actionError}
          confirmLabel={publishing.status === 'DRAFT' ? 'Đăng tin' : 'Đăng lại'}
          onClose={() => {
            setPublishing(null);
            setActionError(null);
          }}
          onConfirm={(expiresAt) => changeStatus.mutate({ id: publishing.id, from: publishing.status, action: 'PUBLISH', expiresAt })}
        />
      )}

      <Modal
        open={closing !== null}
        onClose={() => !changeStatus.isPending && setClosing(null)}
        title="Đóng tin tuyển dụng"
        description={closing?.title}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setClosing(null)} disabled={changeStatus.isPending}>
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={changeStatus.isPending}
              onClick={() => closing && changeStatus.mutate({ id: closing.id, from: closing.status, action: 'CLOSE' })}
            >
              Đóng tin
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Tin đã đóng sẽ không nhận hồ sơ mới và không mở lại được. Các đơn đã nộp vẫn được giữ.
        </p>
      </Modal>
    </div>
  );
}
