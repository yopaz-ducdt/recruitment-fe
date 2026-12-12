import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { CandidatePageHeader } from '@/components/candidate/CandidatePageHeader';
import { ApplicationStatusBadge } from '@/components/applications/ApplicationStatusBadge';
import { Pagination } from '@/components/jobs/Pagination';
import { applicationApi, applicationKeys } from '@/services/applicationApi';
import {
  APPLICATION_STATUS_META,
  APPLICATION_STATUS_ORDER,
  isApplicationOpen,
} from '@/utils/applicationFormat';
import { JOB_STATUS_META, formatDate, formatDateTime } from '@/utils/jobFormat';
import { extractApiErrors } from '@/utils/validation';
import type { ApplicationStatus } from '@/types/application';

const PAGE_SIZE = 10;

type StatusFilter = ApplicationStatus | 'ALL';

function ApplicationHistory({ applicationId }: { applicationId: number }) {
  const historyQuery = useQuery({
    queryKey: applicationKeys.history(applicationId),
    queryFn: () => applicationApi.getHistory(applicationId),
  });

  if (historyQuery.isPending) {
    return (
      <div className="mt-4 space-y-2 border-t border-line pt-4">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  }

  if (historyQuery.error) {
    return <Alert type="error" className="mt-4" message={historyQuery.error.message} />;
  }

  const history = historyQuery.data ?? [];

  return (
    <div className="mt-4 border-t border-line pt-4">
      <h3 className="text-[13px] font-bold text-ink-strong">Lịch sử trạng thái</h3>
      <ol className="mt-3 space-y-3">
        {history.map((entry, index) => (
          <li key={`${entry.changedAt}-${index}`} className="flex gap-3">
            <span className="mt-0.5 flex flex-col items-center">
              <span
                aria-hidden="true"
                className={`size-2.5 rounded-full ${
                  index === history.length - 1 ? 'bg-primary' : 'bg-line'
                }`}
              />
              {index < history.length - 1 && (
                <span aria-hidden="true" className="mt-1 w-px flex-1 bg-line" />
              )}
            </span>
            <div className="min-w-0 pb-1">
              <p className="text-[13px] font-medium text-ink">
                {entry.oldStatus === null
                  ? 'Hồ sơ được gửi tới nhà tuyển dụng'
                  : `${APPLICATION_STATUS_META[entry.oldStatus].label} → ${
                      APPLICATION_STATUS_META[entry.newStatus].label
                    }`}
              </p>
              {entry.note && <p className="mt-0.5 text-[12px] text-muted">{entry.note}</p>}
              <p className="mt-0.5 text-[11px] text-muted tabular-nums">
                {formatDateTime(entry.changedAt)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function CandidateApplications() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(0);
  const [historyId, setHistoryId] = useState<number | null>(null);
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const applicationsQuery = useQuery({
    queryKey: applicationKeys.mine(status === 'ALL' ? null : status, page, PAGE_SIZE),
    queryFn: () =>
      applicationApi.listMine(status === 'ALL' ? null : status, page, PAGE_SIZE),
    placeholderData: (previous) => previous,
  });

  const withdraw = useMutation({
    mutationFn: applicationApi.withdraw,
    onSuccess: async () => {
      setConfirmWithdrawId(null);
      setNotice('Đã rút đơn ứng tuyển.');
      await queryClient.invalidateQueries({ queryKey: applicationKeys.all });
    },
  });

  const actionError = withdraw.error ? extractApiErrors(withdraw.error).generalError : null;
  const applications = applicationsQuery.data?.items ?? [];

  return (
    <div className="space-y-5">
      <CandidatePageHeader
        title="Đơn ứng tuyển của tôi"
        description="Theo dõi trạng thái hồ sơ đã gửi và rút đơn khi cần."
        action={
          <Link to="/jobs">
            <Button variant="outline" size="md">
              Tìm việc làm
            </Button>
          </Link>
        }
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(['ALL', ...APPLICATION_STATUS_ORDER] as StatusFilter[]).map((value) => {
          const label =
            value === 'ALL' ? 'Tất cả' : APPLICATION_STATUS_META[value].label;
          const active = status === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => {
                setStatus(value);
                setPage(0);
                setHistoryId(null);
              }}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                active
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {applicationsQuery.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full rounded-panel" />
          <Skeleton className="h-28 w-full rounded-panel" />
          <Skeleton className="h-28 w-full rounded-panel" />
        </div>
      ) : applicationsQuery.error ? (
        <Alert type="error" message={applicationsQuery.error.message} />
      ) : applications.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">Chưa có đơn ứng tuyển nào</h2>
          <p className="mt-1 text-sm text-muted">
            {status === 'ALL'
              ? 'Hãy tìm việc làm phù hợp và gửi hồ sơ đầu tiên của bạn.'
              : 'Không có đơn nào ở trạng thái này.'}
          </p>
          <Link to="/jobs" className="mt-4 inline-block">
            <Button size="sm">Khám phá việc làm</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {applications.map((application) => {
              const jobOpen = application.job.status === 'PUBLISHED';
              const withdrawable = isApplicationOpen(application.status);
              const withdrawing =
                withdraw.isPending && withdraw.variables === application.id;

              return (
                <article
                  key={application.id}
                  className="rounded-panel border border-line bg-surface p-4 shadow-panel sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {jobOpen ? (
                          <Link
                            to={`/jobs/${application.job.id}`}
                            className="text-[15px] font-bold text-ink-strong hover:text-primary"
                          >
                            {application.job.title}
                          </Link>
                        ) : (
                          <span className="text-[15px] font-bold text-ink-strong">
                            {application.job.title}
                          </span>
                        )}
                        <ApplicationStatusBadge status={application.status} />
                        {!jobOpen && (
                          <span className="text-[11px] font-medium text-muted">
                            Tin {JOB_STATUS_META[application.job.status].label.toLowerCase()}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] text-muted">
                        {application.job.companyName} · Nộp{' '}
                        {formatDate(application.appliedAt)}
                      </p>
                      <p className="mt-1 text-[12px] text-muted">
                        CV đã nộp:{' '}
                        <span className="font-medium text-ink">
                          {application.resume?.originalFilename ?? 'Không còn CV đính kèm'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-full"
                        onClick={() =>
                          setHistoryId(historyId === application.id ? null : application.id)
                        }
                      >
                        {historyId === application.id ? 'Ẩn lịch sử' : 'Lịch sử'}
                      </Button>
                      {application.status === 'INTERVIEWING' && (
                        <Link to="/candidate/interviews">
                          <Button variant="outline" size="sm" className="rounded-full">
                            Lịch phỏng vấn
                          </Button>
                        </Link>
                      )}
                      {withdrawable && confirmWithdrawId !== application.id && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          onClick={() => setConfirmWithdrawId(application.id)}
                        >
                          Rút đơn
                        </Button>
                      )}
                    </div>
                  </div>

                  {application.coverLetter && (
                    <p className="mt-3 whitespace-pre-line rounded-panel bg-surface-muted/70 p-3 text-[13px] leading-6 text-ink">
                      {application.coverLetter}
                    </p>
                  )}

                  {confirmWithdrawId === application.id && (
                    <div className="mt-3 rounded-panel border border-danger/30 bg-danger-soft p-3">
                      <p className="text-[13px] font-medium text-danger">
                        Rút đơn ứng tuyển này? Nhà tuyển dụng sẽ không còn thấy hồ sơ của bạn.
                      </p>
                      <div className="mt-2 flex gap-2">
                        <Button
                          variant="danger"
                          size="sm"
                          isLoading={withdrawing}
                          onClick={() => withdraw.mutate(application.id)}
                        >
                          Xác nhận rút
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmWithdrawId(null)}
                        >
                          Hủy
                        </Button>
                      </div>
                    </div>
                  )}

                  {historyId === application.id && (
                    <ApplicationHistory applicationId={application.id} />
                  )}
                </article>
              );
            })}
          </div>

          <Pagination
            page={applicationsQuery.data?.page ?? 0}
            totalPages={applicationsQuery.data?.totalPages ?? 1}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
