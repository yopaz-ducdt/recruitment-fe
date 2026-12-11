import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { JobCard } from '@/components/jobs/JobCard';
import { Pagination } from '@/components/jobs/Pagination';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';
import { HeartIcon } from '@/components/jobs/icons';
import { CandidatePageHeader } from '@/components/candidate/CandidatePageHeader';
import { savedJobApi, savedJobKeys } from '@/services/interactionApi';
import { extractApiErrors } from '@/utils/validation';
import { formatDateTime } from '@/utils/jobFormat';

const PAGE_SIZE = 10;

export function SavedJobs() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: savedJobKeys.list(page, PAGE_SIZE),
    queryFn: () => savedJobApi.list(page, PAGE_SIZE),
    placeholderData: (previous) => previous,
  });

  const remove = useMutation({
    mutationFn: savedJobApi.unsave,
    onSuccess: async () => {
      setNotice('Đã bỏ lưu tin tuyển dụng.');
      await queryClient.invalidateQueries({ queryKey: savedJobKeys.all });
    },
  });

  const removeError = remove.error ? extractApiErrors(remove.error).generalError : null;
  const result = query.data;

  return (
    <div className="space-y-5">
      <CandidatePageHeader
        title="Việc làm đã lưu"
        description="Những tin bạn đã bookmark. Tin hết hạn vẫn được giữ lại để bạn dễ dàng dọn dẹp."
      />

      {notice && <Alert type="success" message={notice} />}
      {removeError && <Alert type="error" message={removeError} />}

      <div className="flex flex-wrap gap-3 text-sm font-semibold">
        <Link to="/candidate/followed-companies" className="text-primary hover:text-primary-strong">
          Công ty đang theo dõi →
        </Link>
        <Link to="/candidate/job-alerts" className="text-primary hover:text-primary-strong">
          Job alert của tôi →
        </Link>
      </div>

      {query.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-32 w-full rounded-panel" />
          <Skeleton className="h-32 w-full rounded-panel" />
        </div>
      ) : query.error ? (
        <Alert type="error" message={query.error.message} />
      ) : !result || result.items.length === 0 ? (
        <Card className="py-12 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <HeartIcon className="size-6" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-ink-strong">
            Bạn chưa lưu tin tuyển dụng nào
          </h2>
          <p className="mt-1 text-sm text-muted">
            Nhấn biểu tượng trái tim trên tin tuyển dụng để lưu lại xem sau.
          </p>
          <Link to="/jobs" className="mt-4 inline-block">
            <Button size="sm">Tìm việc làm</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {result.items.map((item) => {
              const isPending = remove.isPending && remove.variables === item.job.id;
              if (!item.available) {
                return (
                  <Card key={item.job.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <CompanyLogo name={item.job.company.name} logoUrl={item.job.company.logoUrl} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-ink-strong">{item.job.title}</h3>
                          <Badge variant="warning">Không còn công khai</Badge>
                        </div>
                        <p className="mt-1 text-[12px] text-muted">
                          {item.job.company.name} · Đã lưu {formatDateTime(item.savedAt)}
                        </p>
                        <p className="mt-1 text-[12px] text-muted">
                          Tin có thể đã đóng, hết hạn hoặc công ty đang tạm ngưng.
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full text-danger hover:bg-danger-soft"
                      isLoading={isPending}
                      onClick={() => remove.mutate(item.job.id)}
                    >
                      Bỏ lưu
                    </Button>
                  </Card>
                );
              }
              return (
                <div key={item.job.id} className="space-y-1">
                  <JobCard
                    job={item.job}
                    saved
                    onToggleSave={() => remove.mutate(item.job.id)}
                  />
                  <p className="px-1 text-[11px] text-muted">
                    Đã lưu {formatDateTime(item.savedAt)}
                  </p>
                </div>
              );
            })}
          </div>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
