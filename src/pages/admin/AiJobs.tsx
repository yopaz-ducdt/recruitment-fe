import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { StatusTabs, type StatusTab } from '@/components/admin/StatusTabs';
import { TablePagination } from '@/components/admin/TablePagination';
import { adminDashboardApi, adminDashboardKeys } from '@/services/adminDashboardApi';
import { adminOpsApi, adminOpsKeys } from '@/services/adminOpsApi';
import type { AiJobResponse, AiJobStatus } from '@/types/adminOps';
import { aiJobStatusMeta, aiTaskLabel, formatAdminDateTime } from '@/utils/adminLabels';
import { patchAdminDashboard } from '@/utils/dashboardCounts';
import { extractApiErrors } from '@/utils/validation';

const PAGE_SIZE = 20;

const statusFromUrl = (value: string | null): AiJobStatus | null =>
  value === 'QUEUED' || value === 'RUNNING' || value === 'SUCCEEDED' || value === 'FAILED' ? value : null;

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={id}
      onClick={(event) => {
        event.stopPropagation();
        void navigator.clipboard?.writeText(id).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="rounded-sm font-mono text-xs text-muted hover:text-primary"
    >
      {copied ? 'Đã sao chép' : `${id.slice(0, 8)}…`}
    </button>
  );
}

export function AdminAiJobs() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<AiJobStatus | null>(() => statusFromUrl(searchParams.get('status')));
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: adminOpsKeys.aiJobs({ status, page, size: PAGE_SIZE }),
    queryFn: () => adminOpsApi.aiJobs({ status, page, size: PAGE_SIZE }),
    placeholderData: (previous) => previous,
    refetchInterval: (current) =>
      current.state.data?.items.some((job) => job.status === 'QUEUED' || job.status === 'RUNNING')
        ? 10_000
        : false,
  });

  const summaryQuery = useQuery({
    queryKey: adminDashboardKeys.all,
    queryFn: adminDashboardApi.get,
    staleTime: 5 * 60_000,
  });

  const retry = useMutation({
    mutationFn: adminOpsApi.retryAiJob,
    onSuccess: async (job) => {
      setNotice(`Đã đưa tác vụ ${job.id.slice(0, 8)}… vào hàng đợi chạy lại.`);
      setActionError(null);
      // Chỉ tác vụ lỗi mới được thử lại.
      patchAdminDashboard(queryClient, (data) => ({ failedAiJobs: Math.max(0, data.failedAiJobs - 1) }));
      await queryClient.invalidateQueries({ queryKey: adminOpsKeys.all });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError ?? 'Không thử lại được tác vụ.'),
  });

  const [confirmingAll, setConfirmingAll] = useState(false);
  const failedCount = summaryQuery.data?.failedAiJobs ?? 0;
  const retryAll = useMutation({
    mutationFn: adminOpsApi.retryFailedAiJobs,
    onSuccess: async ({ retried, remaining }) => {
      setNotice(
        `Đã đưa ${retried} tác vụ vào hàng đợi chạy lại.` +
          (remaining > 0 ? ` Còn ${remaining} tác vụ lỗi, bấm lần nữa để chạy tiếp.` : ''),
      );
      patchAdminDashboard(queryClient, () => ({ failedAiJobs: remaining }));
      setPage(0);
      await queryClient.invalidateQueries({ queryKey: adminOpsKeys.all });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError ?? 'Không chạy lại được các tác vụ.'),
    onSettled: () => setConfirmingAll(false),
  });

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const tabs: StatusTab<AiJobStatus>[] = [
    { value: null, label: 'Tất cả' },
    { value: 'QUEUED', label: 'Đang chờ' },
    { value: 'RUNNING', label: 'Đang chạy' },
    { value: 'FAILED', label: 'Lỗi', count: summaryQuery.data?.failedAiJobs },
    { value: 'SUCCEEDED', label: 'Thành công' },
  ];

  const columns: DataTableColumn<AiJobResponse>[] = [
    { key: 'id', header: 'Mã tác vụ', cell: (job) => <CopyId id={job.id} /> },
    { key: 'task', header: 'Loại', className: 'whitespace-nowrap font-medium', cell: (job) => aiTaskLabel[job.taskType] },
    {
      key: 'target',
      header: 'Đối tượng',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (job) =>
        [job.resumeId !== null ? `CV #${job.resumeId}` : null, job.jobId !== null ? `Tin #${job.jobId}` : null]
          .filter(Boolean)
          .join(' · ') || '—',
    },
    {
      key: 'attempts',
      header: 'Lần thử',
      headerClassName: 'text-right',
      className: 'text-right tabular-nums',
      cell: (job) => (
        <span className={job.attempts >= job.maxAttempts && job.status === 'FAILED' ? 'font-semibold text-danger' : ''}>
          {job.attempts}/{job.maxAttempts}
        </span>
      ),
    },
    {
      key: 'created',
      header: 'Tạo lúc',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (job) => formatAdminDateTime(job.createdAt),
    },
    {
      key: 'completed',
      header: 'Hoàn thành',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (job) => formatAdminDateTime(job.completedAt),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (job) => <Badge variant={aiJobStatusMeta[job.status].tone}>{aiJobStatusMeta[job.status].label}</Badge>,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Hành động</span>,
      className: 'text-right',
      cell: (job) => (
        <div className="flex justify-end gap-1.5" onClick={(event) => event.stopPropagation()}>
          {job.errorMessage && (
            <Button size="sm" variant="ghost" onClick={() => toggle(job.id)} aria-expanded={expanded.has(job.id)}>
              {expanded.has(job.id) ? 'Ẩn lỗi' : 'Xem lỗi'}
            </Button>
          )}
          {job.status === 'FAILED' && (
            <Button
              size="sm"
              variant="outline"
              isLoading={retry.isPending && retry.variables === job.id}
              onClick={() => {
                setNotice(null);
                setActionError(null);
                retry.mutate(job.id);
              }}
            >
              Thử lại
            </Button>
          )}
        </div>
      ),
    },
  ];

  const result = listQuery.data;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Tác vụ AI"
        description="Hàng đợi phân tích CV, tạo vector và đối sánh do worker Python xử lý. Danh sách tự làm mới mỗi 10 giây khi còn tác vụ đang chờ hoặc đang chạy."
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      {failedCount > 0 && (
        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={() => {
              setNotice(null);
              setActionError(null);
              setConfirmingAll(true);
            }}
          >
            Chạy lại tất cả tác vụ lỗi ({failedCount})
          </Button>
        </div>
      )}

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
        loading={listQuery.isPending}
        error={listQuery.error?.message ?? null}
        onRetry={() => void listQuery.refetch()}
        emptyTitle="Không có tác vụ"
        emptyDescription="Chưa có tác vụ nào ở trạng thái này."
        renderExpanded={(job) =>
          job.errorMessage && expanded.has(job.id) ? (
            <pre className="max-h-48 overflow-auto rounded-control bg-ink p-3 font-mono text-xs leading-5 whitespace-pre-wrap text-white/90">
              {job.errorMessage}
            </pre>
          ) : null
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

      <Modal
        open={confirmingAll}
        onClose={() => !retryAll.isPending && setConfirmingAll(false)}
        title="Chạy lại tất cả tác vụ lỗi"
        description={`${failedCount} tác vụ`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmingAll(false)} disabled={retryAll.isPending}>
              Hủy
            </Button>
            <Button isLoading={retryAll.isPending} onClick={() => retryAll.mutate()}>
              Chạy lại
            </Button>
          </div>
        }
      >
        <p className="text-sm text-ink">
          Nếu nguyên nhân lỗi chưa được xử lý (ví dụ worker hoặc dịch vụ AI đang hỏng), các tác vụ sẽ lỗi lại.
        </p>
      </Modal>
    </div>
  );
}
