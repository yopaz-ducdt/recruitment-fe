import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { ApiErrorResponse } from '@/types/api';

/** `GET /companies/me` answers 404 while the recruiter does not belong to a company yet. */
const isNotFound = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) && error.response?.status === 404;

const COMPANY_STATUS_LABEL = {
  PENDING: 'Chờ duyệt',
  VERIFIED: 'Đã xác minh',
  REJECTED: 'Bị từ chối',
  SUSPENDED: 'Tạm ngưng',
} as const;

const COMPANY_STATUS_VARIANT = {
  PENDING: 'warning',
  VERIFIED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'neutral',
} as const;

const MEMBERSHIP_ROLE_LABEL = {
  OWNER: 'Chủ sở hữu',
  ADMIN: 'Quản trị viên',
  MEMBER: 'Thành viên',
} as const;

export const RecruiterDashboard = () => {
  const companyQuery = useQuery({
    queryKey: foundationKeys.company(),
    queryFn: foundationApi.getMyCompany,
    retry: (failureCount, error) => !isNotFound(error) && failureCount < 1,
  });

  const myRequestsQuery = useQuery({
    queryKey: foundationKeys.myJoinRequests(),
    queryFn: foundationApi.getMyJoinRequests,
    enabled: companyQuery.isError,
  });

  const company = companyQuery.isSuccess ? companyQuery.data : null;
  const pendingRequest = myRequestsQuery.data?.find((request) => request.status === 'PENDING');
  const hasUnexpectedError = companyQuery.error && !isNotFound(companyQuery.error);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Không gian nhà tuyển dụng
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Tổng quan</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Theo dõi trạng thái công ty và các bước cần hoàn tất trước khi đăng tin tuyển dụng.
          </p>
        </header>
        {company?.status === 'VERIFIED' && (
          <Button variant="secondary" size="md">
            + Đăng tin mới
          </Button>
        )}
      </div>

      {hasUnexpectedError && <Alert type="error" message={companyQuery.error?.message ?? ''} />}

      {companyQuery.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : company ? (
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-ink">{company.name}</h2>
            <Badge variant={COMPANY_STATUS_VARIANT[company.status]}>
              {COMPANY_STATUS_LABEL[company.status]}
            </Badge>
          </div>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <p><span className="text-muted">Mã số thuế: </span>{company.taxCode}</p>
            <p><span className="text-muted">Lĩnh vực: </span>{company.industry || '—'}</p>
            <p><span className="text-muted">Quy mô: </span>{company.sizeRange || '—'}</p>
            <p><span className="text-muted">Vai trò của bạn: </span>{MEMBERSHIP_ROLE_LABEL[company.myRole]}</p>
          </div>
          {company.status !== 'VERIFIED' && (
            <Alert
              type="info"
              className="mt-4"
              message={
                company.status === 'PENDING'
                  ? 'Công ty đang chờ quản trị viên duyệt. Bạn có thể bổ sung thông tin trong lúc chờ.'
                  : 'Công ty cần được xác minh lại trước khi có thể đăng tin tuyển dụng.'
              }
            />
          )}
          <Link
            to="/recruiter/company"
            className="mt-4 inline-block text-sm font-semibold text-primary hover:text-primary-strong"
          >
            Quản lý hồ sơ công ty →
          </Link>
        </Card>
      ) : (
        <Card>
          <h2 className="font-semibold text-ink">Bạn chưa thuộc công ty nào</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Đăng ký công ty của bạn, hoặc gửi yêu cầu gia nhập một công ty đã được xác minh.
          </p>
          {pendingRequest && (
            <Alert
              type="info"
              className="mt-4"
              message={`Yêu cầu gia nhập ${pendingRequest.company.name} đang chờ duyệt.`}
            />
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/recruiter/company">
              <Button size="sm">Đăng ký công ty</Button>
            </Link>
            <Link to="/recruiter/join">
              <Button size="sm" variant="outline">Gia nhập công ty đã xác minh</Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
};
