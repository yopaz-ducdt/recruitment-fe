import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/jobs/Pagination';
import { adminOpsApi, adminOpsKeys } from '@/services/adminOpsApi';
import { extractApiErrors } from '@/utils/validation';
import { formatDateTime } from '@/utils/jobFormat';
import type { AiJobStatus, AiTaskType } from '@/types/adminOps';

const PAGE_SIZE = 20;

type StatusFilter = AiJobStatus | 'ALL';

const STATUS_META: Record<
  AiJobStatus,
  { label: string; variant: 'warning' | 'primary' | 'success' | 'danger' }
> = {
  QUEUED: { label: 'Chờ chạy', variant: 'warning' },
  RUNNING: { label: 'Đang chạy', variant: 'primary' },
  SUCCEEDED: { label: 'Thành công', variant: 'success' },
  FAILED: { label: 'Thất bại', variant: 'danger' },
};

const TASK_LABEL: Record<AiTaskType, string> = {
  PARSE_RESUME: 'Bóc tách CV',
  EMBED_RESUME: 'Embedding CV',
  EMBED_JOB: 'Embedding tin',
  MATCH: 'Matching',
  MATCH_RESUME: 'Matching CV',
  MATCH_JOB: 'Matching tin',
};

const TABS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'QUEUED', label: 'Chờ chạy' },
  { value: 'RUNNING', label: 'Đang chạy' },
  { value: 'FAILED', label: 'Thất bại' },
  { value: 'SUCCEEDED', label: 'Thành công' },
];

const STATUS_FROM_URL = (value: string | null): StatusFilter =>
  value === 'QUEUED' || value === 'RUNNING' || value === 'SUCCEEDED' || value === 'FAILED'
    ? value
    : 'ALL';

export function AdminAiJobs() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<StatusFilter>(() =>
    STATUS_FROM_URL(searchParams.get('status')),
  );
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: adminOpsKeys.aiJobs({
      status: status === 'ALL' ? null : status,
      page,
      size: PAGE_SIZE,
    }),
    queryFn: () =>
      adminOpsApi.aiJobs({
        status: status === 'ALL' ? null : status,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: (previous) => previous,
    refetchInterval: (current) =>
      current.state.data?.items.some(
        (job) => job.status === 'QUEUED' || job.status === 'RUNNING',
      )
        ? 10_000
        : false,
  });

  const retry = useMutation({
    mutationFn: adminOpsApi.retryAiJob,
    onSuccess: async (job) => {
      setNotice(`Đã đưa tác vụ ${job.id} vào hàng đợi chạy lại.`);
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: adminOpsKeys.all });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const result = query.data;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Quản trị</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Tác vụ AI</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Theo dõi hàng đợi bóc tách CV, embedding và matching. Tác vụ thất bại có thể được đưa vào
          hàng đợi chạy lại.
        </p>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatus(tab.value);
              setPage(0);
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

      {query.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-32 w-full rounded-panel" />
          <Skeleton className="h-32 w-full rounded-panel" />
        </div>
      ) : query.error ? (
        <Alert type="error" message={query.error.message} />
      ) : !result || result.items.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">Không có tác vụ phù hợp</h2>
          <p className="mt-1 text-sm text-muted">Thử chọn trạng thái khác.</p>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {result.items.map((job) => {
              const statusMeta = STATUS_META[job.status];
              return (
                <Card key={job.id} className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        <Badge variant="neutral">{TASK_LABEL[job.taskType]}</Badge>
                        <span className="font-mono text-[11px] text-muted">{job.id}</span>
                      </div>
                      <p className="mt-2 text-[12px] text-muted">
                        Lần thử {job.attempts}/{job.maxAttempts}
                        {job.resumeId !== null ? ` · CV #${job.resumeId}` : ''}
                        {job.jobId !== null ? ` · Tin #${job.jobId}` : ''}
                      </p>
                      <p className="mt-1 text-[11px] text-muted">
                        Tạo {formatDateTime(job.createdAt)}
                        {job.startedAt ? ` · Bắt đầu ${formatDateTime(job.startedAt)}` : ''}
                        {job.completedAt ? ` · Xong ${formatDateTime(job.completedAt)}` : ''}
                      </p>
                      {job.errorMessage && (
                        <p className="mt-2 rounded-control bg-danger-soft p-2.5 text-[12px] leading-5 text-danger">
                          {job.errorMessage}
                        </p>
                      )}
                    </div>
                    {job.status === 'FAILED' && (
                      <div className="flex shrink-0 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          isLoading={retry.isPending && retry.variables === job.id}
                          onClick={() => {
                            setActionError(null);
                            setNotice(null);
                            retry.mutate(job.id);
                          }}
                        >
                          Chạy lại
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
