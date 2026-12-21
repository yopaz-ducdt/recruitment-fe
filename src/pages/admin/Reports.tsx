import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { DetailDrawer, DetailField } from '@/components/admin/DetailDrawer';
import { StatusTabs, type StatusTab } from '@/components/admin/StatusTabs';
import { TablePagination } from '@/components/admin/TablePagination';
import { adminDashboardApi, adminDashboardKeys } from '@/services/adminDashboardApi';
import { reportApi, reportKeys } from '@/services/reportApi';
import type { ReportResponse, ReportStatus } from '@/types/report';
import { formatAdminDateTime, reportStatusMeta, reportTargetLabel } from '@/utils/adminLabels';
import { patchAdminDashboard } from '@/utils/dashboardCounts';
import { extractApiErrors } from '@/utils/validation';

const PAGE_SIZE = 20;

type Outcome = 'RESOLVED' | 'DISMISSED';

const OUTCOMES: { value: Outcome; title: string; description: string }[] = [
  { value: 'RESOLVED', title: 'Đã xử lý', description: 'Báo cáo đúng, đã có biện pháp với đối tượng.' },
  { value: 'DISMISSED', title: 'Bác bỏ', description: 'Báo cáo không có căn cứ hoặc trùng lặp.' },
];

const isOpen = (report: ReportResponse): boolean => report.status === 'OPEN' || report.status === 'REVIEWING';

export function AdminReports() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ReportStatus | null>('OPEN');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<ReportResponse | null>(null);
  const [outcome, setOutcome] = useState<Outcome>('RESOLVED');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: reportKeys.adminList({ status, page, size: PAGE_SIZE }),
    queryFn: () => reportApi.adminList({ status, page, size: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  });

  const summaryQuery = useQuery({
    queryKey: adminDashboardKeys.all,
    queryFn: adminDashboardApi.get,
    staleTime: 5 * 60_000,
  });

  const handle = useMutation({
    mutationFn: (report: ReportResponse) =>
      reportApi.handle(report.id, { status: outcome, note: note.trim() || undefined }),
    onSuccess: async (report, previous) => {
      if (previous.status === 'OPEN' && report.status !== 'OPEN') {
        patchAdminDashboard(queryClient, (data) => ({ openReports: Math.max(0, data.openReports - 1) }));
      }
      setSelected(null);
      setNote('');
      setActionError(null);
      setNotice(`Báo cáo #${report.id}: ${reportStatusMeta[report.status].label}.`);
      await queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError ?? 'Không xử lý được báo cáo.'),
  });

  const openReport = (report: ReportResponse) => {
    setSelected(report);
    setOutcome('RESOLVED');
    setNote('');
    setActionError(null);
  };

  const tabs: StatusTab<ReportStatus>[] = [
    { value: 'OPEN', label: 'Đang mở', count: summaryQuery.data?.openReports },
    { value: 'REVIEWING', label: 'Đang xem xét' },
    { value: 'RESOLVED', label: 'Đã xử lý' },
    { value: 'DISMISSED', label: 'Đã bác bỏ' },
    { value: null, label: 'Tất cả' },
  ];

  const columns: DataTableColumn<ReportResponse>[] = [
    {
      key: 'id',
      header: 'Mã',
      className: 'whitespace-nowrap font-semibold text-ink-strong tabular-nums',
      cell: (report) => `#${report.id}`,
    },
    {
      key: 'target',
      header: 'Đối tượng',
      cell: (report) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Badge variant="neutral">{reportTargetLabel[report.targetType]}</Badge>
          <span className="text-xs text-muted tabular-nums">#{report.targetId}</span>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Lý do',
      className: 'max-w-sm',
      cell: (report) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{report.reason}</p>
          {report.details && <p className="truncate text-xs text-muted">{report.details}</p>}
        </div>
      ),
    },
    {
      key: 'reporter',
      header: 'Người báo cáo',
      className: 'text-muted tabular-nums',
      cell: (report) => `#${report.reporterId}`,
    },
    {
      key: 'created',
      header: 'Ngày gửi',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (report) => formatAdminDateTime(report.createdAt),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (report) => (
        <Badge variant={reportStatusMeta[report.status].tone}>{reportStatusMeta[report.status].label}</Badge>
      ),
    },
    {
      key: 'action',
      header: <span className="sr-only">Hành động</span>,
      className: 'text-right',
      cell: (report) =>
        isOpen(report) ? (
          <Button
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation();
              openReport(report);
            }}
          >
            Xử lý
          </Button>
        ) : null,
    },
  ];

  const result = listQuery.data;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Báo cáo vi phạm"
        description="Xem xét báo cáo về tin tuyển dụng, công ty và người dùng. Xử lý báo cáo chỉ đổi trạng thái báo cáo; muốn khóa công ty hay người dùng thì làm ở trang tương ứng."
      />

      {notice && <Alert type="success" message={notice} />}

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
        rowKey={(report) => report.id}
        loading={listQuery.isPending}
        error={listQuery.error?.message ?? null}
        onRetry={() => void listQuery.refetch()}
        onRowClick={openReport}
        selectedKey={selected?.id ?? null}
        emptyTitle="Không có báo cáo"
        emptyDescription="Chưa có báo cáo nào ở trạng thái này."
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

      <DetailDrawer
        open={selected !== null}
        onClose={() => !handle.isPending && setSelected(null)}
        title={selected ? `Báo cáo #${selected.id}` : 'Báo cáo'}
        subtitle={
          selected && (
            <span className="flex items-center gap-2">
              <Badge variant={reportStatusMeta[selected.status].tone}>{reportStatusMeta[selected.status].label}</Badge>
              <span>
                {reportTargetLabel[selected.targetType]} #{selected.targetId}
              </span>
            </span>
          )
        }
        footer={
          selected && isOpen(selected) ? (
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setSelected(null)} disabled={handle.isPending}>
                Hủy
              </Button>
              <Button
                variant={outcome === 'DISMISSED' ? 'outline' : 'primary'}
                isLoading={handle.isPending}
                onClick={() => handle.mutate(selected)}
              >
                {outcome === 'RESOLVED' ? 'Đánh dấu đã xử lý' : 'Bác bỏ báo cáo'}
              </Button>
            </div>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-6">
            <section className="rounded-panel bg-surface-muted p-4">
              <p className="text-sm font-semibold text-ink-strong">{selected.reason}</p>
              {selected.details && (
                <p className="mt-1.5 text-[13px] leading-6 whitespace-pre-line text-muted">{selected.details}</p>
              )}
            </section>

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DetailField label="Người báo cáo">#{selected.reporterId}</DetailField>
              <DetailField label="Ngày gửi">{formatAdminDateTime(selected.createdAt)}</DetailField>
              <DetailField label="Người xử lý">{selected.reviewedBy ? `#${selected.reviewedBy}` : '—'}</DetailField>
              <DetailField label="Ngày xử lý">{formatAdminDateTime(selected.resolvedAt)}</DetailField>
              {selected.adminNote && (
                <DetailField label="Ghi chú quản trị" wide>
                  {selected.adminNote}
                </DetailField>
              )}
            </dl>

            {isOpen(selected) && (
              <section className="space-y-4 border-t border-line pt-5">
                <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">Kết quả xử lý</h3>
                {actionError && <Alert type="error" message={actionError} />}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Kết quả xử lý">
                  {OUTCOMES.map((option) => {
                    const active = outcome === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setOutcome(option.value)}
                        className={`rounded-panel border p-3 text-left transition-colors ${
                          active ? 'border-primary bg-primary-soft' : 'border-line hover:border-primary/40'
                        }`}
                      >
                        <p className={`text-sm font-semibold ${active ? 'text-primary' : 'text-ink-strong'}`}>
                          {option.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-muted">{option.description}</p>
                      </button>
                    );
                  })}
                </div>
                <Textarea
                  label="Ghi chú (tùy chọn)"
                  rows={3}
                  maxLength={1000}
                  value={note}
                  placeholder="Ghi lại căn cứ xử lý..."
                  onChange={(event) => setNote(event.target.value)}
                />
                <p className="text-xs text-muted">Người báo cáo không nhận được thông báo khi báo cáo được xử lý.</p>
              </section>
            )}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
