import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/Textarea';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { DetailDrawer, DetailField } from '@/components/admin/DetailDrawer';
import { SearchIcon } from '@/components/admin/AdminIcons';
import { StatusTabs, type StatusTab } from '@/components/admin/StatusTabs';
import { TablePagination } from '@/components/admin/TablePagination';
import { adminDashboardApi, adminDashboardKeys } from '@/services/adminDashboardApi';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { AdminCompanyResponse, CompanyStatus } from '@/types/foundation';
import { companyStatusMeta, formatAdminDateTime } from '@/utils/adminLabels';
import { moveCount, patchAdminDashboard } from '@/utils/dashboardCounts';
import { extractApiErrors } from '@/utils/validation';

const PAGE_SIZE = 10;

interface CompanyAction {
  target: CompanyStatus;
  label: string;
  variant: 'primary' | 'outline' | 'danger';
}

/** Mirrors AdminCompanyService.isAllowedTransition in the backend. */
const actionsFor = (company: AdminCompanyResponse): CompanyAction[] => {
  switch (company.status) {
    case 'PENDING':
      return [
        { target: 'VERIFIED', label: 'Xác minh', variant: 'primary' },
        { target: 'REJECTED', label: 'Từ chối', variant: 'danger' },
      ];
    case 'VERIFIED':
      return [{ target: 'SUSPENDED', label: 'Tạm khóa', variant: 'danger' }];
    case 'SUSPENDED':
      return company.verifiedAt ? [{ target: 'VERIFIED', label: 'Mở khóa', variant: 'primary' }] : [];
    default:
      return [];
  }
};

const requiresReason = (status: CompanyStatus): boolean => status === 'REJECTED' || status === 'SUSPENDED';

function CompanyAvatar({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  return logoUrl ? (
    <img src={logoUrl} alt="" className="size-9 shrink-0 rounded-control border border-line object-cover" />
  ) : (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-primary-soft text-sm font-bold text-primary uppercase">
      {name.charAt(0)}
    </span>
  );
}

export function CompanyApprovals() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<CompanyStatus | null>('PENDING');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [pending, setPending] = useState<{ company: AdminCompanyResponse; target: CompanyStatus } | null>(null);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const query = {
    ...(status ? { status } : {}),
    ...(search.trim() ? { q: search.trim() } : {}),
    page,
    size: PAGE_SIZE,
  };

  const companiesQuery = useQuery({
    queryKey: foundationKeys.adminCompanies(query),
    queryFn: () => foundationApi.getAdminCompanies(query),
  });

  const summaryQuery = useQuery({
    queryKey: adminDashboardKeys.all,
    queryFn: adminDashboardApi.get,
    staleTime: 5 * 60_000,
  });
  const counts = summaryQuery.data?.companiesByStatus;

  const detailQuery = useQuery({
    queryKey: foundationKeys.adminCompany(detailId ?? 0),
    queryFn: () => foundationApi.getAdminCompany(detailId as number),
    enabled: detailId !== null,
    retry: false,
  });
  const detail = detailQuery.data;

  const updateStatus = useMutation({
    mutationFn: ({ id, target, note }: { id: number; from: CompanyStatus; target: CompanyStatus; note?: string }) =>
      foundationApi.updateCompanyStatus(id, { status: target, reason: note }),
    onSuccess: async (company, { from }) => {
      patchAdminDashboard(queryClient, (data) => ({
        companiesByStatus: moveCount(data.companiesByStatus, from, company.status),
      }));
      setPending(null);
      setReason('');
      setFeedback({
        type: 'success',
        message: `${company.name}: ${companyStatusMeta[company.status].label}.`,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['foundation', 'admin-companies'] }),
        queryClient.invalidateQueries({ queryKey: ['foundation', 'admin-company'] }),
      ]);
    },
    onError: (error) => {
      setPending(null);
      setFeedback({ type: 'error', message: extractApiErrors(error).generalError ?? 'Không cập nhật được trạng thái.' });
    },
  });

  const runAction = (company: AdminCompanyResponse, target: CompanyStatus) => {
    setFeedback(null);
    if (requiresReason(target)) {
      setReason('');
      setPending({ company, target });
      return;
    }
    updateStatus.mutate({ id: company.id, from: company.status, target });
  };

  const tabs: StatusTab<CompanyStatus>[] = [
    { value: 'PENDING', label: 'Chờ duyệt', count: counts?.PENDING },
    { value: 'VERIFIED', label: 'Đã xác minh', count: counts?.VERIFIED },
    { value: 'REJECTED', label: 'Bị từ chối', count: counts?.REJECTED },
    { value: 'SUSPENDED', label: 'Tạm khóa', count: counts?.SUSPENDED },
    { value: null, label: 'Tất cả' },
  ];

  const columns: DataTableColumn<AdminCompanyResponse>[] = [
    {
      key: 'company',
      header: 'Doanh nghiệp',
      cell: (company) => (
        <div className="flex max-w-60 min-w-0 items-center gap-3">
          <CompanyAvatar name={company.name} logoUrl={company.logoUrl} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-strong" title={company.name}>
              {company.name}
            </p>
            <p className="truncate text-xs text-muted" title={company.industry ?? undefined}>
              {company.industry || 'Chưa có ngành'}
            </p>
          </div>
        </div>
      ),
    },
    { key: 'tax', header: 'Mã số thuế', cell: (company) => <span className="tabular-nums">{company.taxCode || '—'}</span> },
    {
      key: 'owner',
      header: 'Người tạo',
      cell: (company) =>
        company.owner ? (
          <div className="max-w-44 min-w-0">
            <p className="truncate" title={company.owner.fullName}>
              {company.owner.fullName}
            </p>
            <p className="truncate text-xs text-muted" title={company.owner.email}>
              {company.owner.email}
            </p>
          </div>
        ) : (
          '—'
        ),
    },
    {
      key: 'members',
      header: 'Thành viên',
      headerClassName: 'text-center',
      className: 'text-center tabular-nums',
      cell: (company) => company.memberCount,
    },
    {
      key: 'created',
      header: 'Ngày gửi',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (company) => new Date(company.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (company) => (
        <Badge variant={companyStatusMeta[company.status].tone}>{companyStatusMeta[company.status].label}</Badge>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Hành động</span>,
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (company) => (
        <div className="flex justify-end gap-1.5" onClick={(event) => event.stopPropagation()}>
          {actionsFor(company).map((action) => (
            <Button
              key={action.target}
              size="sm"
              variant={action.variant === 'danger' ? 'outline' : action.variant}
              className={action.variant === 'danger' ? 'border-danger/50! text-danger! hover:bg-danger-soft!' : ''}
              disabled={updateStatus.isPending}
              onClick={() => runAction(company, action.target)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      ),
    },
  ];

  const result = companiesQuery.data;

  // Duyệt hết hàng của trang cuối thì lùi về trang trước, tránh kẹt ở trang rỗng.
  if (result && page > 0 && page >= result.totalPages) {
    setPage(Math.max(0, result.totalPages - 1));
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Duyệt doanh nghiệp"
        description="Xác minh hồ sơ doanh nghiệp mới, tạm khóa doanh nghiệp vi phạm. Chỉ doanh nghiệp đã xác minh mới hiển thị tin với ứng viên."
      />

      {feedback && <Alert type={feedback.type} message={feedback.message} />}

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
        rowKey={(company) => company.id}
        loading={companiesQuery.isPending}
        error={companiesQuery.error?.message ?? null}
        onRetry={() => void companiesQuery.refetch()}
        onRowClick={(company) => setDetailId(company.id)}
        selectedKey={detailId}
        emptyTitle="Không có doanh nghiệp phù hợp"
        emptyDescription="Thử trạng thái hoặc từ khóa khác."
        toolbar={
          <label className="relative block max-w-sm">
            <span className="sr-only">Tìm doanh nghiệp</span>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              placeholder="Tìm theo tên hoặc mã số thuế"
              value={search}
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                setPage(0);
              }}
              className="h-9 w-full rounded-control border border-line bg-surface pr-3 pl-9 text-sm text-ink outline-none placeholder:text-muted-light focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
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

      <DetailDrawer
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title={detail?.name ?? 'Chi tiết doanh nghiệp'}
        subtitle={
          detail && (
            <span className="flex items-center gap-2">
              <Badge variant={companyStatusMeta[detail.status].tone}>{companyStatusMeta[detail.status].label}</Badge>
              <span className="tabular-nums">{detail.memberCount} thành viên</span>
            </span>
          )
        }
        footer={
          detail && actionsFor(detail).length > 0 ? (
            <div className="flex justify-end gap-2">
              {actionsFor(detail).map((action) => (
                <Button
                  key={action.target}
                  variant={action.variant}
                  disabled={updateStatus.isPending}
                  onClick={() => runAction(detail, action.target)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          ) : undefined
        }
      >
        {detailQuery.isPending ? (
          <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted">
            <Spinner /> Đang tải chi tiết...
          </div>
        ) : detailQuery.error ? (
          <Alert type="error" message={detailQuery.error.message} />
        ) : detail ? (
          <div className="space-y-6">
            {detail.reviewNote && (
              <div className="rounded-panel border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
                <span className="font-semibold">Ghi chú duyệt: </span>
                {detail.reviewNote}
              </div>
            )}
            <section>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Thông tin doanh nghiệp</h3>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DetailField label="Mã số thuế">{detail.taxCode}</DetailField>
                <DetailField label="Ngành">{detail.industry || '—'}</DetailField>
                <DetailField label="Quy mô">{detail.sizeRange || '—'}</DetailField>
                <DetailField label="Slug">{detail.slug}</DetailField>
                <DetailField label="Địa chỉ" wide>
                  {detail.address || '—'}
                </DetailField>
                <DetailField label="Website" wide>
                  {detail.website ? (
                    <a href={detail.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      {detail.website}
                    </a>
                  ) : (
                    '—'
                  )}
                </DetailField>
              </dl>
            </section>
            <section>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Người tạo</h3>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DetailField label="Họ tên">{detail.owner?.fullName ?? '—'}</DetailField>
                <DetailField label="Số điện thoại">{detail.owner?.phone || '—'}</DetailField>
                <DetailField label="Email" wide>
                  {detail.owner?.email ?? '—'}
                </DetailField>
              </dl>
            </section>
            <section>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Mốc thời gian</h3>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DetailField label="Ngày gửi">{formatAdminDateTime(detail.createdAt)}</DetailField>
                <DetailField label="Cập nhật">{formatAdminDateTime(detail.updatedAt)}</DetailField>
                <DetailField label="Ngày xác minh">{formatAdminDateTime(detail.verifiedAt)}</DetailField>
              </dl>
            </section>
            {detail.description && (
              <section>
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Giới thiệu</h3>
                <p className="text-sm leading-6 whitespace-pre-line text-ink">{detail.description}</p>
              </section>
            )}
          </div>
        ) : null}
      </DetailDrawer>

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title={pending?.target === 'REJECTED' ? 'Từ chối doanh nghiệp' : 'Tạm khóa doanh nghiệp'}
        description={pending ? `${pending.company.name} sẽ nhận được lý do này.` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPending(null)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={updateStatus.isPending}
              disabled={!reason.trim()}
              onClick={() =>
                pending && updateStatus.mutate({ id: pending.company.id, from: pending.company.status, target: pending.target, note: reason.trim() })
              }
            >
              Xác nhận
            </Button>
          </div>
        }
      >
        <Textarea
          label="Lý do"
          required
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Modal>
    </div>
  );
}
