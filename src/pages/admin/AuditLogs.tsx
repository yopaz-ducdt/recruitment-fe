import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/jobs/Pagination';
import { adminOpsApi, adminOpsKeys } from '@/services/adminOpsApi';
import { formatDateTime } from '@/utils/jobFormat';

const PAGE_SIZE = 20;

export function AdminAuditLogs() {
  const [entityType, setEntityType] = useState('');
  const [entityId, setEntityId] = useState('');
  const [actorId, setActorId] = useState('');
  const [page, setPage] = useState(0);

  const query = useQuery({
    queryKey: adminOpsKeys.auditLogs({
      entityType,
      entityId,
      actorId,
      page,
      size: PAGE_SIZE,
    }),
    queryFn: () =>
      adminOpsApi.auditLogs({
        entityType,
        entityId,
        actorId,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: (previous) => previous,
  });

  const result = query.data;
  const hasFilters = Boolean(entityType.trim() || entityId.trim() || actorId.trim());

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Quản trị</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Nhật ký hoạt động</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Các thay đổi quan trọng do quản trị viên hoặc hệ thống thực hiện: duyệt công ty, xử lý báo
          cáo, cấu hình, model version và retry tác vụ AI.
        </p>
      </header>

      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            label="Loại đối tượng"
            value={entityType}
            placeholder="Ví dụ: COMPANY, REPORT"
            onChange={(event) => {
              setEntityType(event.target.value);
              setPage(0);
            }}
          />
          <Input
            label="Mã đối tượng"
            value={entityId}
            placeholder="ID của đối tượng"
            onChange={(event) => {
              setEntityId(event.target.value);
              setPage(0);
            }}
          />
          <Input
            label="Mã người thực hiện"
            type="number"
            min={1}
            step={1}
            value={actorId}
            placeholder="ID quản trị viên"
            onChange={(event) => {
              setActorId(event.target.value);
              setPage(0);
            }}
          />
        </div>
        {hasFilters && (
          <Button
            size="sm"
            variant="ghost"
            className="mt-3"
            onClick={() => {
              setEntityType('');
              setEntityId('');
              setActorId('');
              setPage(0);
            }}
          >
            Xóa bộ lọc
          </Button>
        )}
      </Card>

      {query.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full rounded-panel" />
          <Skeleton className="h-28 w-full rounded-panel" />
        </div>
      ) : query.error ? (
        <Alert type="error" message={query.error.message} />
      ) : !result || result.items.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">Chưa có nhật ký phù hợp</h2>
          <p className="mt-1 text-sm text-muted">
            {hasFilters ? 'Thử bỏ bớt bộ lọc.' : 'Các thao tác quản trị sẽ được ghi nhận tại đây.'}
          </p>
        </Card>
      ) : (
        <>
          <div className="space-y-2.5">
            {result.items.map((log) => (
              <Card key={log.id} padding="sm" className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{log.action}</Badge>
                      <span className="text-[12px] font-medium text-ink">
                        {log.entityType} #{log.entityId}
                      </span>
                      <span className="text-[11px] text-muted">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-muted">
                      Người thực hiện: {log.actorId === null ? 'Hệ thống' : `#${log.actorId}`}
                    </p>
                  </div>
                </div>
                {log.details && Object.keys(log.details).length > 0 && (
                  <pre className="max-h-48 overflow-auto rounded-control bg-surface-muted p-2.5 text-[11px] leading-5 text-ink">
                    {JSON.stringify(log.details, null, 2)}
                  </pre>
                )}
              </Card>
            ))}
          </div>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
