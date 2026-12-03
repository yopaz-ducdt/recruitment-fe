import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Spinner } from '@/components/ui/Spinner';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type {
  CompanySummaryResponse,
  CreateJoinRequestRequest,
  JoinRequestStatus,
} from '@/types/foundation';
import { extractApiErrors } from '@/utils/validation';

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

function JoinRequestForm({
  company,
  isPending,
  error,
  onCancelSubmit,
  onSubmit,
}: {
  company: CompanySummaryResponse;
  isPending: boolean;
  error?: string;
  onCancelSubmit: () => void;
  onSubmit: (payload: CreateJoinRequestRequest) => void;
}) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      companyId: company.id,
      fullName: String(formData.get('fullName') ?? '').trim(),
      jobTitle: String(formData.get('jobTitle') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      message: String(formData.get('message') ?? '').trim(),
    });
  };

  return (
    <Card>
      <h2 className="text-lg font-semibold text-ink">Gia nhập {company.name}</h2>
      <p className="mt-1 text-sm text-muted">
        Quản trị viên công ty sẽ xem và phản hồi yêu cầu của bạn.
      </p>
      {error && <Alert type="error" message={error} className="mt-4" />}
      <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
        <Input name="fullName" label="Họ và tên" required maxLength={150} autoComplete="name" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input name="jobTitle" label="Chức danh" maxLength={120} />
          <Input name="phone" label="Số điện thoại" type="tel" maxLength={30} />
        </div>
        <Textarea
          name="message"
          label="Lời nhắn"
          maxLength={500}
          rows={3}
          placeholder="Giới thiệu ngắn về kinh nghiệm của bạn."
        />
        <div className="flex gap-2">
          <Button type="submit" isLoading={isPending}>Gửi yêu cầu</Button>
          <Button type="button" variant="outline" onClick={onCancelSubmit}>Huỷ</Button>
        </div>
      </form>
    </Card>
  );
}

export function JoinCompany() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<CompanySummaryResponse | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const companiesQuery = useQuery({
    queryKey: foundationKeys.recruiterCompanies(query),
    queryFn: () => foundationApi.searchRecruiterCompanies(query),
    enabled: query.trim().length >= 2,
  });

  const myRequestsQuery = useQuery({
    queryKey: foundationKeys.myJoinRequests(),
    queryFn: foundationApi.getMyJoinRequests,
  });

  const createRequest = useMutation({
    mutationFn: (payload: CreateJoinRequestRequest) => foundationApi.createJoinRequest(payload),
    onSuccess: async () => {
      setSelected(null);
      setFormError(null);
      setNotice('Đã gửi yêu cầu gia nhập. Vui lòng chờ quản trị viên công ty duyệt.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.myJoinRequests() });
    },
    onError: (error) => setFormError(extractApiErrors(error).generalError),
  });

  const cancelRequest = useMutation({
    mutationFn: (id: number) => foundationApi.cancelJoinRequest(id),
    onSuccess: async () => {
      setNotice('Đã huỷ yêu cầu gia nhập.');
      await queryClient.invalidateQueries({ queryKey: foundationKeys.myJoinRequests() });
    },
  });

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(searchInput.trim());
  };

  const requests = myRequestsQuery.data ?? [];
  const hasPending = requests.some((request) => request.status === 'PENDING');

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Không gian nhà tuyển dụng
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Tìm công ty để gia nhập</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Chỉ các công ty đã được xác minh mới nhận yêu cầu gia nhập.
        </p>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {hasPending && (
        <Alert
          type="info"
          message="Bạn đang có một yêu cầu chờ duyệt. Hãy huỷ yêu cầu đó trước khi gửi yêu cầu mới."
        />
      )}

      <Card>
        <form className="flex flex-wrap items-end gap-3" onSubmit={handleSearch}>
          <div className="min-w-64 flex-1">
            <Input
              label="Tìm công ty"
              placeholder="Nhập tên công ty hoặc mã số thuế"
              hint="Tối thiểu 2 ký tự."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          <Button type="submit" disabled={searchInput.trim().length < 2}>
            Tìm kiếm
          </Button>
        </form>

        <div className="mt-5">
          {query.trim().length < 2 ? (
            <p className="text-sm text-muted">Nhập ít nhất 2 ký tự để tìm công ty.</p>
          ) : companiesQuery.isPending ? (
            <div className="flex items-center gap-3 text-sm text-muted">
              <Spinner /> Đang tìm công ty...
            </div>
          ) : companiesQuery.error ? (
            <Alert type="error" message={companiesQuery.error.message} />
          ) : companiesQuery.data.length === 0 ? (
            <p className="text-sm text-muted">Không tìm thấy công ty đã xác minh phù hợp.</p>
          ) : (
            <ul className="divide-y divide-line">
              {companiesQuery.data.map((company) => (
                <li key={company.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{company.name}</p>
                    <p className="text-xs text-muted">
                      {[company.industry, company.address, company.sizeRange]
                        .filter(Boolean)
                        .join(' • ') || '—'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelected(company);
                      setFormError(null);
                    }}
                    disabled={hasPending}
                  >
                    Gửi yêu cầu
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      {selected && (
        <JoinRequestForm
          key={selected.id}
          company={selected}
          isPending={createRequest.isPending}
          error={formError ?? undefined}
          onCancelSubmit={() => setSelected(null)}
          onSubmit={(payload) => createRequest.mutate(payload)}
        />
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-ink">
          Yêu cầu đã gửi
        </h2>
        {myRequestsQuery.isPending ? (
          <div className="flex items-center gap-3 text-sm text-muted">
            <Spinner /> Đang tải...
          </div>
        ) : myRequestsQuery.error ? (
          <Alert type="error" message={myRequestsQuery.error.message} />
        ) : requests.length === 0 ? (
          <Card>
            <p className="text-sm text-muted">Bạn chưa gửi yêu cầu gia nhập nào.</p>
          </Card>
        ) : (
          <div className="grid gap-3">
            {requests.map((request) => (
              <Card key={request.id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{request.company.name}</span>
                    <Badge variant={statusVariant[request.status]}>
                      {statusLabel[request.status]}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Gửi lúc {new Date(request.createdAt).toLocaleString('vi-VN')}
                  </p>
                  {request.reviewNote && (
                    <p className="mt-1 text-xs text-danger">Lý do: {request.reviewNote}</p>
                  )}
                </div>
                {request.status === 'PENDING' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => cancelRequest.mutate(request.id)}
                    isLoading={cancelRequest.isPending && cancelRequest.variables === request.id}
                  >
                    Huỷ yêu cầu
                  </Button>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
