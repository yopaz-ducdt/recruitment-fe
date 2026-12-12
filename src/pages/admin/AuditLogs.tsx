import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { TablePagination } from '@/components/admin/TablePagination';
import { adminOpsApi, adminOpsKeys } from '@/services/adminOpsApi';
import type { AuditLogResponse } from '@/types/adminOps';
import { auditActionLabel, auditEntityLabel, formatAdminDateTime } from '@/utils/adminLabels';

const PAGE_SIZE = 20;

const fieldClass =
  'h-9 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-muted-light focus:border-primary focus:ring-4 focus:ring-primary/10';

const formatValue = (value: unknown): string => {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

function DetailsTable({ details }: { details: Record<string, unknown> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[minmax(140px,max-content)_1fr]">
      {Object.entries(details).map(([key, value]) => (
        <div key={key} className="contents">
          <dt className="font-mono text-xs text-muted">{key}</dt>
          <dd className="font-mono text-xs break-all text-ink">{formatValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AdminAuditLogs() {
  const [entityType, setEntityType] = useState('');
  const [entityId, setEntityId] = useState('');
  const [actorId, setActorId] = useState('');
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<number | null>(null);

  const listQuery = useQuery({
    queryKey: adminOpsKeys.auditLogs({ entityType, entityId, actorId, page, size: PAGE_SIZE }),
    queryFn: () => adminOpsApi.auditLogs({ entityType, entityId, actorId, page, size: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  });

  const hasFilters = Boolean(entityType || entityId.trim() || actorId.trim());
  const resetPage = () => setPage(0);

  const columns: DataTableColumn<AuditLogResponse>[] = [
    {
      key: 'time',
      header: 'Thời điểm',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (log) => formatAdminDateTime(log.createdAt),
    },
    {
      key: 'actor',
      header: 'Người thực hiện',
      className: 'whitespace-nowrap tabular-nums',
      cell: (log) => (log.actorId === null ? <Badge variant="neutral">Hệ thống</Badge> : `#${log.actorId}`),
    },
    {
      key: 'action',
      header: 'Hành động',
      cell: (log) => (
        <div className="min-w-0">
          <p className="font-medium text-ink-strong">{auditActionLabel[log.action] ?? log.action}</p>
          <p className="font-mono text-[11px] text-muted">{log.action}</p>
        </div>
      ),
    },
    {
      key: 'entity',
      header: 'Đối tượng',
      className: 'whitespace-nowrap',
      cell: (log) => (
        <span>
          {auditEntityLabel[log.entityType] ?? log.entityType}{' '}
          <span className="text-muted tabular-nums">#{log.entityId}</span>
        </span>
      ),
    },
    {
      key: 'details',
      header: <span className="sr-only">Chi tiết</span>,
      className: 'text-right',
      cell: (log) =>
        log.details && Object.keys(log.details).length > 0 ? (
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={expanded === log.id}
            onClick={(event) => {
              event.stopPropagation();
              setExpanded((current) => (current === log.id ? null : log.id));
            }}
          >
            {expanded === log.id ? 'Thu gọn' : 'Chi tiết'}
          </Button>
        ) : null,
    },
  ];

  const result = listQuery.data;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Nhật ký hoạt động"
        description="Các thay đổi quan trọng do quản trị viên hoặc hệ thống thực hiện: duyệt doanh nghiệp, xử lý báo cáo, đổi cài đặt, phiên bản mô hình và thử lại tác vụ AI."
      />

      <DataTable
        columns={columns}
        rows={result?.items}
        rowKey={(log) => log.id}
        loading={listQuery.isPending}
        error={listQuery.error?.message ?? null}
        onRetry={() => void listQuery.refetch()}
        emptyTitle="Chưa có nhật ký phù hợp"
        emptyDescription={hasFilters ? 'Thử bỏ bớt bộ lọc.' : 'Các thao tác quản trị sẽ được ghi lại tại đây.'}
        renderExpanded={(log) =>
          expanded === log.id && log.details ? <DetailsTable details={log.details} /> : null
        }
        toolbar={
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid w-full gap-1 text-xs font-medium text-muted sm:w-52">
              Loại đối tượng
              <select
                value={entityType}
                onChange={(event) => {
                  setEntityType(event.currentTarget.value);
                  resetPage();
                }}
                className={fieldClass}
              >
                <option value="">Tất cả</option>
                {Object.entries(auditEntityLabel).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid w-full gap-1 text-xs font-medium text-muted sm:w-40">
              Mã đối tượng
              <input
                value={entityId}
                placeholder="VD: 12"
                onChange={(event) => {
                  setEntityId(event.currentTarget.value);
                  resetPage();
                }}
                className={fieldClass}
              />
            </label>
            <label className="grid w-full gap-1 text-xs font-medium text-muted sm:w-40">
              Mã người thực hiện
              <input
                type="number"
                min={1}
                value={actorId}
                placeholder="VD: 1"
                onChange={(event) => {
                  setActorId(event.currentTarget.value);
                  resetPage();
                }}
                className={fieldClass}
              />
            </label>
            {hasFilters && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEntityType('');
                  setEntityId('');
                  setActorId('');
                  resetPage();
                }}
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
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
    </div>
  );
}
