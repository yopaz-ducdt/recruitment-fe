import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';
import { SearchIcon, VerifiedBadgeIcon } from '@/components/recruiter/RecruiterIcons';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { CompanySummaryResponse, CreateJoinRequestRequest } from '@/types/foundation';
import { formatAdminDateTime, joinRequestStatusMeta } from '@/utils/adminLabels';
import { extractApiErrors } from '@/utils/validation';

export function JoinCompany() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<CompanySummaryResponse | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(searchInput.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const companiesQuery = useQuery({
    queryKey: foundationKeys.recruiterCompanies(query),
    queryFn: () => foundationApi.searchRecruiterCompanies(query),
    enabled: query.length >= 2,
  });

  const myRequestsQuery = useQuery({ queryKey: foundationKeys.myJoinRequests(), queryFn: foundationApi.getMyJoinRequests });

  const createRequest = useMutation({
    mutationFn: (payload: CreateJoinRequestRequest) => foundationApi.createJoinRequest(payload),
    onSuccess: async (request) => {
      setSelected(null);
      setFormError(null);
      setNotice(`Đã gửi yêu cầu tham gia ${request.company.name}. Chờ chủ sở hữu hoặc quản trị công ty duyệt.`);
      await queryClient.invalidateQueries({ queryKey: foundationKeys.myJoinRequests() });
    },
    onError: (error) => setFormError(extractApiErrors(error).generalError ?? 'Không gửi được yêu cầu.'),
  });

  const cancelRequest = useMutation({
    mutationFn: (id: number) => foundationApi.cancelJoinRequest(id),
    onSuccess: async () => {
      setNotice('Đã hủy yêu cầu tham gia.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.myJoinRequests() });
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    const formData = new FormData(event.currentTarget);
    const value = (key: string) => String(formData.get(key) ?? '').trim();
    if (!value('fullName')) {
      setFormError('Họ tên không được để trống.');
      return;
    }
    createRequest.mutate({
      companyId: selected.id,
      fullName: value('fullName'),
      jobTitle: value('jobTitle'),
      phone: value('phone'),
      message: value('message'),
    });
  };

  const requests = myRequestsQuery.data ?? [];
  const pendingRequest = requests.find((request) => request.status === 'PENDING');
  const companies = companiesQuery.data ?? [];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Tham gia công ty"
        description="Tìm công ty của bạn theo tên hoặc mã số thuế. Chỉ công ty đã xác minh mới nhận yêu cầu tham gia."
      />

      {notice && <Alert type="success" message={notice} />}
      {pendingRequest && (
        <Alert
          type="info"
          message={`Bạn đang có yêu cầu chờ duyệt ở ${pendingRequest.company.name}. Mỗi lần chỉ có một yêu cầu, hủy yêu cầu đó nếu muốn gửi nơi khác.`}
        />
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-panel border border-line bg-surface shadow-panel">
          <div className="border-b border-line p-4">
            <label className="relative block">
              <span className="sr-only">Tìm công ty</span>
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                autoFocus
                value={searchInput}
                placeholder="Nhập tên công ty hoặc mã số thuế (ít nhất 2 ký tự)"
                onChange={(event) => setSearchInput(event.target.value)}
                className="h-11 w-full rounded-control border border-line bg-surface pr-3 pl-11 text-sm text-ink outline-none placeholder:text-muted-light focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </label>
          </div>

          {query.length < 2 ? (
            <EmptyState title="Bắt đầu tìm công ty" description="Gõ tên hoặc mã số thuế, kết quả hiện ngay khi bạn gõ." />
          ) : companiesQuery.isPending ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : companiesQuery.error ? (
            <Alert type="error" message={companiesQuery.error.message} className="m-4" />
          ) : companies.length === 0 ? (
            <EmptyState
              title="Không tìm thấy công ty đã xác minh"
              description="Kiểm tra lại từ khóa. Nếu công ty chưa có trên EasyJob, bạn có thể đăng ký công ty mới."
            />
          ) : (
            <ul className="divide-y divide-line">
              {companies.map((company) => (
                <li key={company.id} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-surface-muted/40">
                  {company.logoUrl ? (
                    <img src={company.logoUrl} alt="" className="size-10 shrink-0 rounded-control object-contain" />
                  ) : (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft font-bold text-primary uppercase">
                      {company.name.charAt(0)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-semibold text-ink-strong">
                      {company.name}
                      {company.status === 'VERIFIED' && <VerifiedBadgeIcon className="size-4 shrink-0 text-primary" />}
                    </p>
                    <p className="truncate text-xs text-muted">
                      MST {company.taxCode}
                      {[company.industry, company.sizeRange && `${company.sizeRange} nhân viên`, company.address]
                        .filter(Boolean)
                        .map((part) => ` · ${part}`)
                        .join('')}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={Boolean(pendingRequest) || company.status !== 'VERIFIED'}
                    onClick={() => {
                      setSelected(company);
                      setFormError(null);
                    }}
                  >
                    Xin tham gia
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-3 xl:sticky xl:top-24">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Yêu cầu của tôi</p>
          {myRequestsQuery.isPending ? (
            <Skeleton className="h-24 w-full rounded-panel" />
          ) : myRequestsQuery.error ? (
            <Alert type="error" message={myRequestsQuery.error.message} />
          ) : requests.length === 0 ? (
            <p className="rounded-panel border border-dashed border-line bg-surface p-4 text-sm text-muted">
              Bạn chưa gửi yêu cầu nào.
            </p>
          ) : (
            requests.map((request) => {
              const meta = joinRequestStatusMeta[request.status];
              return (
                <article key={request.id} className="rounded-panel border border-line bg-surface p-4 shadow-panel">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 truncate font-semibold text-ink-strong">{request.company.name}</p>
                    <Badge variant={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted tabular-nums">Gửi {formatAdminDateTime(request.createdAt)}</p>
                  {request.reviewNote && <p className="mt-2 text-xs text-danger">Lý do: {request.reviewNote}</p>}
                  {request.status === 'REJECTED' && (
                    <p className="mt-1 text-xs text-muted">Bạn có thể gửi lại yêu cầu ngay.</p>
                  )}
                  {request.status === 'PENDING' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2 -ml-2 text-danger hover:bg-danger-soft hover:text-danger"
                      isLoading={cancelRequest.isPending && cancelRequest.variables === request.id}
                      onClick={() => cancelRequest.mutate(request.id)}
                    >
                      Hủy yêu cầu
                    </Button>
                  )}
                </article>
              );
            })
          )}
        </aside>
      </div>

      <Modal
        open={selected !== null}
        onClose={() => !createRequest.isPending && setSelected(null)}
        title={`Xin tham gia ${selected?.name ?? ''}`}
        description="Chủ sở hữu hoặc quản trị công ty sẽ xem thông tin này để duyệt."
      >
        <form key={selected?.id} onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && <Alert type="error" message={formError} />}
          <Input name="fullName" label="Họ và tên" required maxLength={150} autoComplete="name" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input name="jobTitle" label="Chức vụ" maxLength={120} placeholder="VD: Chuyên viên tuyển dụng" />
            <Input name="phone" label="Số điện thoại" type="tel" maxLength={30} autoComplete="tel" />
          </div>
          <Textarea
            name="message"
            label="Lời nhắn"
            maxLength={500}
            rows={3}
            placeholder="VD: Em là nhân sự phòng HR, mới vào công ty tháng này."
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setSelected(null)} disabled={createRequest.isPending}>
              Hủy
            </Button>
            <Button type="submit" isLoading={createRequest.isPending}>
              Gửi yêu cầu
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
