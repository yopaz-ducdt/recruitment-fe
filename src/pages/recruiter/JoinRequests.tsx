import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { StatusTabs, type StatusTab } from '@/components/admin/StatusTabs';
import { TablePagination } from '@/components/admin/TablePagination';
import { useRecruiterProfile } from '@/hooks/useRecruiterProfile';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { CompanyJoinRequestResponse, JoinRequestStatus } from '@/types/foundation';
import { formatAdminDateTime, joinRequestStatusMeta } from '@/utils/adminLabels';
import { extractApiErrors } from '@/utils/validation';

const PAGE_SIZE = 20;

export function CompanyJoinRequests() {
  const queryClient = useQueryClient();
  const { canManageCompany, query: profileQuery } = useRecruiterProfile();
  const [status, setStatus] = useState<JoinRequestStatus | null>('PENDING');
  const [page, setPage] = useState(0);
  const [rejecting, setRejecting] = useState<CompanyJoinRequestResponse | null>(null);
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filter = status ?? 'ALL';
  const requestsQuery = useQuery({
    queryKey: [...foundationKeys.companyJoinRequests(filter), page],
    queryFn: () => foundationApi.getCompanyJoinRequests(filter, page, PAGE_SIZE),
    enabled: canManageCompany,
    placeholderData: (previous) => previous,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['foundation', 'company-join-requests'] });
  const fail = (error: unknown) => setActionError(extractApiErrors(error).generalError ?? 'Thao tác không thành công.');

  const approve = useMutation({
    mutationFn: (id: number) => foundationApi.approveJoinRequest(id),
    onSuccess: async (request) => {
      setActionError(null);
      setNotice(`Đã duyệt ${request.requester.fullName} vào công ty.`);
      await Promise.all([
        invalidate(),
        queryClient.invalidateQueries({ queryKey: foundationKeys.companyMembers() }),
      ]);
    },
    onError: fail,
  });

  const reject = useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) => foundationApi.rejectJoinRequest(id, { reason: note }),
    onSuccess: async (request) => {
      setRejecting(null);
      setReason('');
      setActionError(null);
      setNotice(`Đã từ chối yêu cầu của ${request.requester.fullName}.`);
      await invalidate();
    },
    onError: (error) => {
      setRejecting(null);
      fail(error);
    },
  });

  if (!profileQuery.isPending && !canManageCompany) {
    return (
      <div className="space-y-5">
        <AdminPageHeader title="Yêu cầu tham gia" />
        <Alert type="info" message="Chỉ chủ sở hữu hoặc quản lý công ty mới xử lý được yêu cầu tham gia." />
      </div>
    );
  }

  const tabs: StatusTab<JoinRequestStatus>[] = [
    { value: 'PENDING', label: 'Chờ duyệt' },
    { value: 'APPROVED', label: 'Đã duyệt' },
    { value: 'REJECTED', label: 'Đã từ chối' },
    { value: 'CANCELLED', label: 'Đã hủy' },
    { value: null, label: 'Tất cả' },
  ];

  const columns: DataTableColumn<CompanyJoinRequestResponse>[] = [
    {
      key: 'requester',
      header: 'Người xin tham gia',
      cell: (request) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary uppercase">
            {request.requester.fullName.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-strong">{request.requester.fullName}</p>
            <p className="truncate text-xs text-muted">
              {request.requester.jobTitle || 'Chưa có chức vụ'} · {request.requester.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'message',
      header: 'Lời nhắn',
      className: 'max-w-xs',
      cell: (request) =>
        request.message ? (
          <p className="line-clamp-2 text-[13px] text-ink" title={request.message}>
            {request.message}
          </p>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'created',
      header: 'Ngày gửi',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (request) => formatAdminDateTime(request.createdAt),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (request) => (
        <div>
          <Badge variant={joinRequestStatusMeta[request.status].tone}>{joinRequestStatusMeta[request.status].label}</Badge>
          {request.reviewedBy && (
            <p className="mt-1 text-[11px] text-muted">bởi {request.reviewedBy.fullName}</p>
          )}
          {request.reviewNote && <p className="mt-0.5 text-[11px] text-danger">{request.reviewNote}</p>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Hành động</span>,
      className: 'text-right',
      cell: (request) =>
        request.status === 'PENDING' ? (
          <div className="flex justify-end gap-1.5">
            <Button
              size="sm"
              variant="ghost"
              className="text-danger hover:bg-danger-soft hover:text-danger"
              onClick={() => {
                setReason('');
                setActionError(null);
                setRejecting(request);
              }}
            >
              Từ chối
            </Button>
            <Button
              size="sm"
              isLoading={approve.isPending && approve.variables === request.id}
              onClick={() => {
                setNotice(null);
                approve.mutate(request.id);
              }}
            >
              Duyệt
            </Button>
          </div>
        ) : null,
    },
  ];

  const result = requestsQuery.data;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Yêu cầu tham gia"
        description="Đồng nghiệp xin vào công ty. Người được duyệt trở thành thành viên, chỉ quản lý tin do chính họ đăng."
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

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
        rowKey={(request) => request.id}
        loading={requestsQuery.isPending}
        error={requestsQuery.error?.message ?? null}
        onRetry={() => void requestsQuery.refetch()}
        emptyTitle="Không có yêu cầu nào"
        emptyDescription="Chưa có yêu cầu ở trạng thái này."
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
        open={rejecting !== null}
        onClose={() => !reject.isPending && setRejecting(null)}
        title="Từ chối yêu cầu"
        description={rejecting ? `${rejecting.requester.fullName} sẽ thấy lý do nếu bạn nhập.` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRejecting(null)} disabled={reject.isPending}>
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={reject.isPending}
              onClick={() => rejecting && reject.mutate({ id: rejecting.id, note: reason.trim() })}
            >
              Từ chối
            </Button>
          </div>
        }
      >
        <Textarea
          label="Lý do (tùy chọn)"
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Modal>
    </div>
  );
}
