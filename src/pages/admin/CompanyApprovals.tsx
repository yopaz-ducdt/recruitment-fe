import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { Spinner } from '@/components/ui/Spinner';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { AdminCompanyResponse, CompanyStatus } from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';

type StatusFilter = CompanyStatus | 'ALL';

const statusVariant: Record<CompanyStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  PENDING: 'warning',
  VERIFIED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'neutral',
};

const statusLabel: Record<CompanyStatus, string> = {
  PENDING: 'Chờ duyệt',
  VERIFIED: 'Đã xác minh',
  REJECTED: 'Bị từ chối',
  SUSPENDED: 'Tạm ngưng',
};

/** REJECTED and SUSPENDED require a reason; the backend validates this too. */
const requiresReason = (status: CompanyStatus): boolean =>
  status === 'REJECTED' || status === 'SUSPENDED';

const formatMoment = (value: string | null): string =>
  value ? new Date(value).toLocaleString('vi-VN') : '—';

export function CompanyApprovals() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [acting, setActing] = useState<{ company: AdminCompanyResponse; status: CompanyStatus } | null>(null);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);

  const query = {
    ...(status === 'ALL' ? {} : { status }),
    ...(search.trim() ? { q: search.trim() } : {}),
    page,
    size: 10,
  };

  const companiesQuery = useQuery({
    queryKey: foundationKeys.adminCompanies(query),
    queryFn: () => foundationApi.getAdminCompanies(query),
  });

  const detailQuery = useQuery({
    queryKey: foundationKeys.adminCompany(detailId ?? 0),
    queryFn: () => foundationApi.getAdminCompany(detailId as number),
    enabled: detailId !== null,
    retry: false,
  });
  const detail = detailQuery.data;

  const updateStatus = useMutation({
    mutationFn: ({ id, nextStatus, note }: { id: number; nextStatus: CompanyStatus; note?: string }) =>
      foundationApi.updateCompanyStatus(id, { status: nextStatus, reason: note }),
    onSuccess: async () => {
      setActing(null);
      setReason('');
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: ['foundation', 'admin-companies'] });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const startAction = (company: AdminCompanyResponse, nextStatus: CompanyStatus) => {
    setActionError(null);
    if (requiresReason(nextStatus)) {
      setActing({ company, status: nextStatus });
      setReason('');
      return;
    }
    updateStatus.mutate({ id: company.id, nextStatus });
  };

  const result = companiesQuery.data;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Quản trị</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Duyệt công ty</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Xem thông tin doanh nghiệp và cập nhật trạng thái xác minh.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56">
            <Input
              label="Tìm kiếm"
              type="search"
              placeholder="Tên hoặc mã số thuế"
              value={search}
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                setPage(0);
              }}
            />
          </div>
          <label className="grid gap-1.5 text-sm font-medium text-ink">
            Trạng thái
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.currentTarget.value as StatusFilter);
                setPage(0);
              }}
              className="h-11 min-w-44 rounded-control border border-line bg-surface px-3.5 text-sm text-ink shadow-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
            >
              <option value="PENDING">Chờ duyệt</option>
              <option value="VERIFIED">Đã xác minh</option>
              <option value="REJECTED">Bị từ chối</option>
              <option value="SUSPENDED">Tạm ngưng</option>
              <option value="ALL">Tất cả công ty</option>
            </select>
          </label>
        </div>
      </header>

      {actionError && <Alert type="error" message={actionError} />}
      {updateStatus.data && (
        <Alert type="success" message={`Đã cập nhật trạng thái: ${statusLabel[updateStatus.data.status]}.`} />
      )}

      {companiesQuery.isPending ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted">
          <Spinner /> Đang tải công ty...
        </div>
      ) : companiesQuery.error ? (
        <Alert type="error" message={companiesQuery.error.message} />
      ) : !result || result.items.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="font-semibold text-ink">Không có công ty phù hợp</h2>
          <p className="mt-2 text-sm text-muted">Thử trạng thái hoặc từ khoá khác.</p>
        </Card>
      ) : (
        <>
          <div className="grid gap-4">
            {result.items.map((company) => (
              <Card key={company.id} className="grid gap-5 lg:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <CompanyLogo name={company.name} logoUrl={company.logoUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-lg font-semibold text-ink">{company.name}</h2>
                        <Badge variant={statusVariant[company.status]}>
                          {statusLabel[company.status]}
                        </Badge>
                        <span className="text-xs text-muted">{company.memberCount} thành viên</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <p><span className="text-muted">Mã số thuế: </span>{company.taxCode}</p>
                    <p><span className="text-muted">Lĩnh vực: </span>{company.industry || '—'}</p>
                    <p><span className="text-muted">Quy mô: </span>{company.sizeRange || '—'}</p>
                    <p><span className="text-muted">Địa chỉ: </span>{company.address || '—'}</p>
                    <p className="sm:col-span-2">
                      <span className="text-muted">Website: </span>{company.website || '—'}
                    </p>
                    {company.owner && (
                      <p className="sm:col-span-2">
                        <span className="text-muted">Chủ sở hữu: </span>
                        {company.owner.fullName} ({company.owner.email})
                      </p>
                    )}
                  </div>
                  {company.description && (
                    <p className="mt-4 max-w-3xl text-sm leading-6 text-muted">{company.description}</p>
                  )}
                  {company.reviewNote && (
                    <p className="mt-3 text-xs text-danger">Ghi chú duyệt: {company.reviewNote}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-start gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDetailId(company.id)}
                  >
                    Chi tiết
                  </Button>
                  {company.status !== 'VERIFIED' && (
                    <Button size="sm" onClick={() => startAction(company, 'VERIFIED')}>
                      Xác minh
                    </Button>
                  )}
                  {company.status !== 'REJECTED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startAction(company, 'REJECTED')}
                      disabled={updateStatus.isPending}
                    >
                      Từ chối
                    </Button>
                  )}
                  {company.status !== 'SUSPENDED' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => startAction(company, 'SUSPENDED')}
                      disabled={updateStatus.isPending}
                    >
                      Tạm ngưng
                    </Button>
                  )}
                </div>

                {acting?.company.id === company.id && (
                  <div className="lg:col-span-2">
                    <Textarea
                      label={`Lý do ${acting.status === 'REJECTED' ? 'từ chối' : 'tạm ngưng'}`}
                      required
                      rows={2}
                      maxLength={500}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                    />
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        isLoading={updateStatus.isPending}
                        disabled={!reason.trim()}
                        onClick={() =>
                          updateStatus.mutate({
                            id: company.id,
                            nextStatus: acting.status,
                            note: reason.trim(),
                          })
                        }
                      >
                        Xác nhận
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setActing(null)}>
                        Huỷ
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>

          {result.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <p className="text-muted tabular-nums">
                Trang {result.page + 1} / {result.totalPages} • {result.totalElements} công ty
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={result.page === 0}
                  onClick={() => setPage((current) => Math.max(current - 1, 0))}
                >
                  Trước
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={result.page + 1 >= result.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Sau
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title="Chi tiết công ty"
        description={detail?.name}
        size="lg"
        footer={
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setDetailId(null)}>
              Đóng
            </Button>
          </div>
        }
      >
        {detailQuery.isPending ? (
          <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted">
            <Spinner /> Đang tải chi tiết công ty...
          </div>
        ) : detailQuery.error ? (
          <Alert type="error" message={detailQuery.error.message} />
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <CompanyLogo name={detail.name} logoUrl={detail.logoUrl} size="sm" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-lg font-semibold text-ink">{detail.name}</h3>
                  <Badge variant={statusVariant[detail.status]}>
                    {statusLabel[detail.status]}
                  </Badge>
                  <span className="text-xs text-muted tabular-nums">
                    {detail.memberCount} thành viên
                  </span>
                </div>
              </div>
            </div>

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[12px] text-muted">Mã số thuế</dt>
                <dd className="mt-0.5 font-medium text-ink">{detail.taxCode}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">Slug</dt>
                <dd className="mt-0.5 font-medium text-ink">{detail.slug}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">Lĩnh vực</dt>
                <dd className="mt-0.5 font-medium text-ink">{detail.industry || '—'}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">Quy mô</dt>
                <dd className="mt-0.5 font-medium text-ink">{detail.sizeRange || '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[12px] text-muted">Địa chỉ</dt>
                <dd className="mt-0.5 font-medium text-ink">{detail.address || '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[12px] text-muted">Website</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {detail.website ? (
                    <a
                      href={detail.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      {detail.website}
                    </a>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[12px] text-muted">Chủ sở hữu</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {detail.owner
                    ? `${detail.owner.fullName} (${detail.owner.email})${
                        detail.owner.phone ? ` · ${detail.owner.phone}` : ''
                      }`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">Ngày tạo</dt>
                <dd className="mt-0.5 font-medium text-ink">{formatMoment(detail.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">Cập nhật gần nhất</dt>
                <dd className="mt-0.5 font-medium text-ink">{formatMoment(detail.updatedAt)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-muted">Ngày xác minh</dt>
                <dd className="mt-0.5 font-medium text-ink">{formatMoment(detail.verifiedAt)}</dd>
              </div>
            </dl>

            {detail.description && (
              <div className="border-t border-line pt-4">
                <h4 className="text-[12px] font-semibold uppercase tracking-wide text-muted">
                  Giới thiệu
                </h4>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-ink">
                  {detail.description}
                </p>
              </div>
            )}

            {detail.reviewNote && (
              <div className="rounded-panel border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
                <span className="font-semibold">Ghi chú duyệt: </span>
                {detail.reviewNote}
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
