import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { foundationApi, foundationKeys } from '@/services/foundationApi';

export const AdminDashboard = () => {
  const pendingCompaniesQuery = useQuery({
    queryKey: foundationKeys.adminCompanies({ status: 'PENDING', page: 0, size: 1 }),
    queryFn: () => foundationApi.getAdminCompanies({ status: 'PENDING', page: 0, size: 1 }),
  });

  const allCompaniesQuery = useQuery({
    queryKey: foundationKeys.adminCompanies({ page: 0, size: 1 }),
    queryFn: () => foundationApi.getAdminCompanies({ page: 0, size: 1 }),
  });

  const isLoading = pendingCompaniesQuery.isPending || allCompaniesQuery.isPending;
  const hasError = pendingCompaniesQuery.error ?? allCompaniesQuery.error;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Quản trị</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Tổng quan hệ thống</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Kiểm duyệt doanh nghiệp, danh mục nghề và từ điển kỹ năng.
        </p>
      </header>

      {hasError && <Alert type="error" message={hasError.message} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs font-medium uppercase text-muted">Doanh nghiệp chờ duyệt</p>
          {isLoading ? (
            <Skeleton className="mt-3 h-9 w-16" />
          ) : (
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold tabular-nums text-ink">
                {pendingCompaniesQuery.data?.totalElements ?? 0}
              </span>
              <Badge variant="warning">Chờ xử lý</Badge>
            </div>
          )}
          <Link
            to="/admin/companies"
            className="mt-4 inline-block text-sm font-semibold text-primary hover:text-primary-strong"
          >
            Đi tới kiểm duyệt →
          </Link>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase text-muted">Tổng số doanh nghiệp</p>
          {isLoading ? (
            <Skeleton className="mt-3 h-9 w-16" />
          ) : (
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold tabular-nums text-ink">
                {allCompaniesQuery.data?.totalElements ?? 0}
              </span>
              <Badge variant="primary">Trên hệ thống</Badge>
            </div>
          )}
          <Link
            to="/admin/companies"
            className="mt-4 inline-block text-sm font-semibold text-primary hover:text-primary-strong"
          >
            Xem danh sách công ty →
          </Link>
        </Card>
      </div>
    </div>
  );
};
