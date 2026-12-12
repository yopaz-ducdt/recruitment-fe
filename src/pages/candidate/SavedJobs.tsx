import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/admin/EmptyState';
import { TablePagination } from '@/components/admin/TablePagination';
import { CandidatePanel } from '@/components/candidate/CandidatePanel';
import { JobRowCard } from '@/components/candidate/JobRowCard';
import { savedJobApi, savedJobKeys } from '@/services/interactionApi';
import { EMPLOYMENT_TYPE_LABELS, WORKPLACE_TYPE_LABELS, formatDate, formatRelativeDate, formatSalary } from '@/utils/jobFormat';
import { extractApiErrors } from '@/utils/validation';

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
      setNotice('Đã bỏ lưu tin.');
      await queryClient.invalidateQueries({ queryKey: savedJobKeys.all });
    },
  });

  const removeError = remove.error ? extractApiErrors(remove.error).generalError : null;
  const result = query.data;

  return (
    <CandidatePanel
      title="Việc làm đã lưu"
      description="Tin bạn đã lưu để xem lại. Tin hết hạn vẫn hiện ở đây để bạn dọn dẹp."
      action={
        <Link to="/jobs">
          <Button variant="outline" size="sm">
            Tìm thêm việc
          </Button>
        </Link>
      }
    >
      <div className="space-y-4">
        {notice && <Alert type="success" message={notice} />}
        {removeError && <Alert type="error" message={removeError} />}

        {query.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-32 w-full rounded-panel" />
            <Skeleton className="h-32 w-full rounded-panel" />
          </div>
        ) : query.error ? (
          <Alert type="error" message={query.error.message} />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            title="Bạn chưa lưu việc làm nào"
            description="Bấm biểu tượng trái tim trên tin tuyển dụng để lưu lại xem sau."
            action={
              <Link to="/jobs">
                <Button size="sm">Tìm việc làm</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {result.items.map((item) => {
              const { job } = item;
              const removing = remove.isPending && remove.variables === job.id;
              return (
                <JobRowCard
                  key={job.id}
                  title={job.title}
                  companyName={job.company.name}
                  logoUrl={job.company.logoUrl}
                  to={item.available ? `/jobs/${job.id}` : undefined}
                  salary={item.available ? formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency) : undefined}
                  muted={!item.available}
                  badges={
                    !item.available && (
                      <span className="rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning">
                        Đã hết hạn hoặc ngừng tuyển
                      </span>
                    )
                  }
                  tags={
                    item.available
                      ? [job.location || 'Toàn quốc', EMPLOYMENT_TYPE_LABELS[job.employmentType], WORKPLACE_TYPE_LABELS[job.workplaceType]]
                      : []
                  }
                  meta={
                    <span>
                      Đã lưu {formatRelativeDate(item.savedAt)}
                      {item.available && job.expiresAt ? ` · Hạn nộp ${formatDate(job.expiresAt)}` : ''}
                    </span>
                  }
                  actions={
                    <>
                      {item.available && (
                        <Link to={`/jobs/${job.id}`}>
                          <Button size="sm">Ứng tuyển</Button>
                        </Link>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger hover:bg-danger-soft hover:text-danger"
                        isLoading={removing}
                        onClick={() => {
                          setNotice(null);
                          remove.mutate(job.id);
                        }}
                      >
                        Bỏ lưu
                      </Button>
                    </>
                  }
                />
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
