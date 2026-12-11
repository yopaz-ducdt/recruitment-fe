import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/jobs/Pagination';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
import { BuildingIcon } from '@/components/jobs/icons';
import { CandidatePageHeader } from '@/components/candidate/CandidatePageHeader';
import { companyFollowApi, companyFollowKeys } from '@/services/interactionApi';
import { extractApiErrors } from '@/utils/validation';
import { formatDateTime } from '@/utils/jobFormat';

const PAGE_SIZE = 10;

export function FollowedCompanies() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: companyFollowKeys.list(page, PAGE_SIZE),
    queryFn: () => companyFollowApi.list(page, PAGE_SIZE),
    placeholderData: (previous) => previous,
  });

  const unfollow = useMutation({
    mutationFn: companyFollowApi.unfollow,
    onSuccess: async () => {
      setNotice('Đã bỏ theo dõi công ty.');
      await queryClient.invalidateQueries({ queryKey: companyFollowKeys.all });
    },
  });

  const unfollowError = unfollow.error
    ? extractApiErrors(unfollow.error).generalError
    : null;
  const result = query.data;

  return (
    <div className="space-y-5">
      <CandidatePageHeader
        title="Công ty đang theo dõi"
        description="Nhận thông báo khi công ty bạn quan tâm đăng tin tuyển dụng mới."
      />

      {notice && <Alert type="success" message={notice} />}
      {unfollowError && <Alert type="error" message={unfollowError} />}

      <div className="flex flex-wrap gap-3 text-sm font-semibold">
        <Link to="/candidate/saved-jobs" className="text-primary hover:text-primary-strong">
          Việc làm đã lưu →
        </Link>
        <Link to="/candidate/job-alerts" className="text-primary hover:text-primary-strong">
          Job alert của tôi →
        </Link>
      </div>

      {query.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
          <Skeleton className="h-40 w-full rounded-panel" />
          <Skeleton className="h-40 w-full rounded-panel" />
        </div>
      ) : query.error ? (
        <Alert type="error" message={query.error.message} />
      ) : !result || result.items.length === 0 ? (
        <Card className="py-12 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <BuildingIcon className="size-6" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-ink-strong">
            Bạn chưa theo dõi công ty nào
          </h2>
          <p className="mt-1 text-sm text-muted">
            Mở một tin tuyển dụng và chọn “Theo dõi công ty” trong phần thông tin công ty.
          </p>
          <Link to="/jobs" className="mt-4 inline-block">
            <Button size="sm">Khám phá việc làm</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {result.items.map((item) => {
              const company = item.company;
              return (
                <Card key={company.id} className="space-y-3">
                  <div className="flex items-start gap-3">
                    <CompanyLogo name={company.name} logoUrl={company.logoUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-ink-strong">{company.name}</h2>
                        {!item.available && <Badge variant="warning">Tạm không khả dụng</Badge>}
                      </div>
                      <p className="mt-1 text-[12px] text-muted">
                        {company.industry || 'Chưa cập nhật lĩnh vực'}
                        {company.sizeRange ? ` · ${company.sizeRange}` : ''}
                      </p>
                      {company.address && (
                        <p className="mt-0.5 text-[12px] text-muted">{company.address}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted">
                    <span>
                      <span className="font-semibold text-primary tabular-nums">
                        {item.openJobCount}
                      </span>{' '}
                      tin đang tuyển
                    </span>
                    <span>Theo dõi từ {formatDateTime(item.followedAt)}</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {item.available && item.openJobCount > 0 && (
                      <Link to={`/jobs?keyword=${encodeURIComponent(company.name)}`}>
                        <Button size="sm" variant="outline">
                          Xem tin tuyển dụng
                        </Button>
                      </Link>
                    )}
                    {company.website && (
                      <a href={company.website} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="ghost">
                          Website
                        </Button>
                      </a>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-soft"
                      isLoading={unfollow.isPending && unfollow.variables === company.id}
                      onClick={() => unfollow.mutate(company.id)}
                    >
                      Bỏ theo dõi
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
