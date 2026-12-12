import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/admin/EmptyState';
import { TablePagination } from '@/components/admin/TablePagination';
import { CandidatePanel } from '@/components/candidate/CandidatePanel';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
import { LocationIcon, UsersIcon } from '@/components/jobs/icons';
import { companyFollowApi, companyFollowKeys } from '@/services/interactionApi';
import { formatRelativeDate } from '@/utils/jobFormat';
import { extractApiErrors } from '@/utils/validation';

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

  const unfollowError = unfollow.error ? extractApiErrors(unfollow.error).generalError : null;
  const result = query.data;

  return (
    <CandidatePanel
      title="Công ty đang theo dõi"
      description="Bạn nhận thông báo khi các công ty này đăng tin mới."
    >
      <div className="space-y-4">
        {notice && <Alert type="success" message={notice} />}
        {unfollowError && <Alert type="error" message={unfollowError} />}

        {query.isPending ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-44 rounded-panel" />
            <Skeleton className="h-44 rounded-panel" />
          </div>
        ) : query.error ? (
          <Alert type="error" message={query.error.message} />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            title="Bạn chưa theo dõi công ty nào"
            description="Mở một tin tuyển dụng và bấm “Theo dõi công ty” ở thẻ công ty bên phải."
            action={
              <Link to="/jobs">
                <Button size="sm">Khám phá việc làm</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {result.items.map((item) => {
              const { company } = item;
              return (
                <article
                  key={company.id}
                  className={`flex flex-col overflow-hidden rounded-panel border border-line bg-surface transition-colors hover:border-primary/60 ${
                    item.available ? '' : 'opacity-70'
                  }`}
                >
                  <div className="h-14 bg-linear-to-r from-brand-from to-brand-to" />
                  <div className="-mt-8 flex flex-1 flex-col px-4 pb-4">
                    <div className="w-fit rounded-panel border-2 border-surface bg-surface">
                      <CompanyLogo name={company.name} logoUrl={company.logoUrl} size="sm" />
                    </div>
                    <p className="mt-2 line-clamp-2 text-[15px] font-bold text-ink-strong">{company.name}</p>
                    <p className="truncate text-[13px] text-muted">{company.industry || 'Chưa cập nhật lĩnh vực'}</p>
                    <ul className="mt-2 space-y-1 text-xs text-muted">
                      {company.sizeRange && (
                        <li className="flex items-center gap-1.5">
                          <UsersIcon className="size-3.5" /> {company.sizeRange} nhân viên
                        </li>
                      )}
                      {company.address && (
                        <li className="flex items-center gap-1.5">
                          <LocationIcon className="size-3.5 shrink-0" /> <span className="truncate">{company.address}</span>
                        </li>
                      )}
                    </ul>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      {item.available ? (
                        <span className="rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-primary tabular-nums">
                          {item.openJobCount} việc đang tuyển
                        </span>
                      ) : (
                        <span className="rounded-full bg-warning-soft px-2.5 py-1 font-semibold text-warning">
                          Tạm ngừng hoạt động
                        </span>
                      )}
                      <span className="text-muted">Theo dõi {formatRelativeDate(item.followedAt)}</span>
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2 pt-4">
                      {item.available && item.openJobCount > 0 && (
                        <Link to={`/jobs?q=${encodeURIComponent(company.name)}`}>
                          <Button size="sm" variant="outline">
                            Xem việc đang tuyển
                          </Button>
                        </Link>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger hover:bg-danger-soft hover:text-danger"
                        isLoading={unfollow.isPending && unfollow.variables === company.id}
                        onClick={() => {
                          setNotice(null);
                          unfollow.mutate(company.id);
                        }}
                      >
                        Bỏ theo dõi
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {result && result.totalElements > 0 && (
          <TablePagination
            page={result.page}
            size={result.size}
            totalElements={result.totalElements}
            totalPages={result.totalPages}
            onChange={setPage}
          />
        )}
      </div>
    </CandidatePanel>
  );
}
