import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Textarea';
import { Spinner } from '@/components/ui/Spinner';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { JoinRequestStatus } from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';

type StatusFilter = JoinRequestStatus | 'ALL';

const statusVariant: Record<JoinRequestStatus, 'warning' | 'success' | 'danger' | 'neutral'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
};

const statusLabel: Record<JoinRequestStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã chấp nhận',
  REJECTED: 'Bị từ chối',
  CANCELLED: 'Đã huỷ',
};

export function CompanyJoinRequests() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const requestsQuery = useQuery({
    queryKey: foundationKeys.companyJoinRequests(status),
    queryFn: () => foundationApi.getCompanyJoinRequests(status),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['foundation', 'company-join-requests'] });
  };

  const approve = useMutation({
    mutationFn: (id: number) => foundationApi.approveJoinRequest(id),
    onSuccess: async () => {
      setActionError(null);
      await invalidate();
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const reject = useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) =>
      foundationApi.rejectJoinRequest(id, { reason: note }),
    onSuccess: async () => {
      setRejectingId(null);
      setReason('');
      setActionError(null);
      await invalidate();
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const requests = requestsQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Quản lý công ty
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Yêu cầu gia nhập</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Chỉ chủ sở hữu hoặc quản trị viên công ty mới xử lý được yêu cầu gia nhập.
          </p>
        </div>
        <label className="grid gap-1.5 text-sm font-medium text-ink">
          Trạng thái
          <select
            value={status}
            onChange={(event) => setStatus(event.currentTarget.value as StatusFilter)}
            className="h-11 min-w-44 rounded-control border border-line bg-surface px-3.5 text-sm text-ink shadow-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          >
            <option value="PENDING">Chờ duyệt</option>
            <option value="APPROVED">Đã chấp nhận</option>
            <option value="REJECTED">Bị từ chối</option>
            <option value="CANCELLED">Đã huỷ</option>
            <option value="ALL">Tất cả</option>
          </select>
        </label>
      </header>

      {actionError && <Alert type="error" message={actionError} />}

      {requestsQuery.isPending ? (
        <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-muted">
          <Spinner /> Đang tải yêu cầu...
        </div>
      ) : requestsQuery.error ? (
        <Alert type="error" message={requestsQuery.error.message} />
      ) : requests.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="font-semibold text-ink">Không có yêu cầu nào</h2>
          <p className="mt-2 text-sm text-muted">Thử chọn trạng thái khác.</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {requests.map((request) => (
            <Card key={request.id} className="grid gap-4 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{request.requester.fullName}</span>
                  <Badge variant={statusVariant[request.status]}>
                    {statusLabel[request.status]}
                  </Badge>
                </div>
                <div className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
                  <p><span className="text-muted">Email: </span>{request.requester.email}</p>
                  <p><span className="text-muted">Chức danh: </span>{request.requester.jobTitle || '—'}</p>
                  <p><span className="text-muted">SĐT: </span>{request.requester.phone || '—'}</p>
                  <p><span className="text-muted">Gửi lúc: </span>{new Date(request.createdAt).toLocaleString('vi-VN')}</p>
                </div>
                {request.message && (
                  <p className="mt-3 rounded-panel bg-surface-muted p-3 text-sm leading-6 text-ink">
                    {request.message}
                  </p>
                )}
                {request.reviewNote && (
                  <p className="mt-2 text-xs text-danger">Lý do từ chối: {request.reviewNote}</p>
                )}
                {request.reviewedBy && request.reviewedAt && (
                  <p className="mt-2 text-xs text-muted">
                    Xử lý bởi {request.reviewedBy.fullName} • {new Date(request.reviewedAt).toLocaleString('vi-VN')}
                  </p>
                )}
              </div>

              {request.status === 'PENDING' && (
                <div className="flex flex-col gap-2">
                  <Button
                    size="sm"
                    onClick={() => approve.mutate(request.id)}
                    isLoading={approve.isPending && approve.variables === request.id}
                  >
                    Chấp nhận
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRejectingId(request.id);
                      setReason('');
                      setActionError(null);
                    }}
                  >
                    Từ chối
                  </Button>
                </div>
              )}

              {rejectingId === request.id && (
                <div className="lg:col-span-2">
                  <Textarea
                    label="Lý do từ chối"
                    maxLength={500}
                    rows={2}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Có thể bỏ trống."
                  />
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => reject.mutate({ id: request.id, note: reason.trim() })}
                      isLoading={reject.isPending}
                    >
                      Xác nhận từ chối
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRejectingId(null)}>
                      Huỷ
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
