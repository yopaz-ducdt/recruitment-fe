import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { Pagination } from '@/components/jobs/Pagination';
import { reportApi, reportKeys } from '@/services/reportApi';
import { extractApiErrors } from '@/utils/validation';
import { formatDateTime } from '@/utils/jobFormat';
import type { ReportResponse, ReportStatus } from '@/types/report';

const PAGE_SIZE = 10;

type StatusFilter = ReportStatus | 'ALL';

const STATUS_META: Record<
  ReportStatus,
  { label: string; variant: 'warning' | 'primary' | 'success' | 'neutral' }
> = {
  OPEN: { label: 'Mới', variant: 'warning' },
  REVIEWING: { label: 'Đang xem xét', variant: 'primary' },
  RESOLVED: { label: 'Đã xử lý', variant: 'success' },
  DISMISSED: { label: 'Bỏ qua', variant: 'neutral' },
};

const TARGET_LABEL = {
  JOB: 'Tin tuyển dụng',
  COMPANY: 'Công ty',
  USER: 'Người dùng',
} as const;

const TABS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'OPEN', label: 'Mới' },
  { value: 'REVIEWING', label: 'Đang xem xét' },
  { value: 'RESOLVED', label: 'Đã xử lý' },
  { value: 'DISMISSED', label: 'Bỏ qua' },
];

export function AdminReports() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>('OPEN');
  const [page, setPage] = useState(0);
  const [handling, setHandling] = useState<ReportResponse | null>(null);
  const [nextStatus, setNextStatus] = useState<'RESOLVED' | 'DISMISSED'>('RESOLVED');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: reportKeys.adminList({
      status: status === 'ALL' ? null : status,
      page,
      size: PAGE_SIZE,
    }),
    queryFn: () =>
      reportApi.adminList({
        status: status === 'ALL' ? null : status,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: (previous) => previous,
  });

  const handle = useMutation({
    mutationFn: () =>
      reportApi.handle(handling?.id as number, {
        status: nextStatus,
        note: note.trim() || undefined,
      }),
    onSuccess: async (report) => {
      setHandling(null);
      setNote('');
      setActionError(null);
      setNotice(`Đã ${report.status === 'RESOLVED' ? 'xử lý' : 'bỏ qua'} báo cáo #${report.id}.`);
      await queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const openHandle = (report: ReportResponse) => {
    setHandling(report);
    setNextStatus('RESOLVED');
    setNote('');
    setActionError(null);
  };

  const result = query.data;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Quản trị</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Báo cáo vi phạm</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Xem xét báo cáo về tin tuyển dụng, công ty và người dùng. Chỉ đánh dấu đã xử lý hoặc bỏ
          qua; hệ thống không tự thay đổi đối tượng bị báo cáo.
        </p>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {actionError && !handling && <Alert type="error" message={actionError} />}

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
          <h2 className="text-base font-semibold text-ink-strong">Không có báo cáo phù hợp</h2>
          <p className="mt-1 text-sm text-muted">Thử chọn trạng thái khác.</p>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {result.items.map((report) => {
              const statusMeta = STATUS_META[report.status];
              const canHandle = report.status === 'OPEN' || report.status === 'REVIEWING';
              return (
                <Card key={report.id} className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-ink-strong">Báo cáo #{report.id}</span>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        <Badge variant="neutral">{TARGET_LABEL[report.targetType]}</Badge>
                        <span className="text-[11px] text-muted">
                          Đối tượng #{report.targetId}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-ink">{report.reason}</p>
                      {report.details && (
                        <p className="mt-1 whitespace-pre-line text-[13px] leading-6 text-muted">
                          {report.details}
                        </p>
                      )}
                      <p className="mt-2 text-[11px] text-muted">
                        Người báo cáo #{report.reporterId} · {formatDateTime(report.createdAt)}
                      </p>
                      {report.adminNote && (
                        <p className="mt-1 text-[12px] text-danger">
                          Ghi chú xử lý: {report.adminNote}
                        </p>
                      )}
                    </div>
                    {canHandle && (
                      <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openHandle(report)}
                        >
                          Xử lý báo cáo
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

      <Modal
        open={handling !== null}
        onClose={() => {
          if (!handle.isPending) {
            setHandling(null);
            setActionError(null);
          }
        }}
        title={`Xử lý báo cáo #${handling?.id ?? ''}`}
        description={`${handling ? TARGET_LABEL[handling.targetType] : ''} #${handling?.targetId ?? ''}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => setHandling(null)}
              disabled={handle.isPending}
            >
              Hủy
            </Button>
            <Button
              variant={nextStatus === 'DISMISSED' ? 'outline' : 'primary'}
              isLoading={handle.isPending}
              onClick={() => handle.mutate()}
            >
              {nextStatus === 'RESOLVED' ? 'Đánh dấu đã xử lý' : 'Bỏ qua báo cáo'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {actionError && <Alert type="error" message={actionError} />}
          {handling && (
            <div className="rounded-panel bg-surface-muted p-3 text-[13px] leading-6 text-ink">
              <p className="font-semibold">{handling.reason}</p>
              {handling.details && (
                <p className="mt-1 whitespace-pre-line text-muted">{handling.details}</p>
              )}
            </div>
          )}
          <Select
            label="Kết quả xử lý"
            value={nextStatus}
            onChange={(event) =>
              setNextStatus(event.target.value as 'RESOLVED' | 'DISMISSED')
            }
            hint="Chỉ RESOLVED và DISMISSED được backend chấp nhận."
          >
            <option value="RESOLVED">Đã xử lý (RESOLVED)</option>
            <option value="DISMISSED">Bỏ qua (DISMISSED)</option>
          </Select>
          <Textarea
            label="Ghi chú quản trị (tùy chọn)"
            rows={4}
            maxLength={1000}
            value={note}
            placeholder="Ghi lại căn cứ xử lý..."
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
