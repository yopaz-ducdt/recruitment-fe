import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApplicationStatusBadge } from '@/components/applications/ApplicationStatusBadge';
import { EmptyState } from '@/components/admin/EmptyState';
import { StatusTabs, type StatusTab } from '@/components/admin/StatusTabs';
import { TablePagination } from '@/components/admin/TablePagination';
import { CandidatePanel } from '@/components/candidate/CandidatePanel';
import { JobRowCard } from '@/components/candidate/JobRowCard';
import { applicationApi, applicationKeys } from '@/services/applicationApi';
import type { ApplicationStatus, CandidateApplicationResponse } from '@/types/application';
import { APPLICATION_STATUS_META, APPLICATION_STATUS_ORDER, isApplicationOpen } from '@/utils/applicationFormat';
import { JOB_STATUS_META, formatDate, formatDateTime } from '@/utils/jobFormat';
import { extractApiErrors } from '@/utils/validation';

const PAGE_SIZE = 10;
const PIPELINE: ApplicationStatus[] = ['APPLIED', 'REVIEWING', 'INTERVIEWING', 'OFFERED', 'HIRED'];

function ProgressSteps({ status }: { status: ApplicationStatus }) {
  if (status === 'REJECTED' || status === 'WITHDRAWN') return null;
  const reached = PIPELINE.indexOf(status);
  return (
    <ol className="mt-3 grid grid-cols-5 gap-1" aria-label="Tiến trình đơn">
      {PIPELINE.map((step, index) => (
        <li key={step} className="space-y-1">
          <span className={`block h-1 rounded-full ${index <= reached ? 'bg-primary' : 'bg-surface-muted'}`} />
          <span className={`block truncate text-[10px] ${index <= reached ? 'font-semibold text-primary' : 'text-muted'}`}>
            {APPLICATION_STATUS_META[step].label}
          </span>
        </li>
      ))}
    </ol>
  );
}

function ApplicationHistory({ applicationId }: { applicationId: number }) {
  const historyQuery = useQuery({
    queryKey: applicationKeys.history(applicationId),
    queryFn: () => applicationApi.getHistory(applicationId),
  });

  if (historyQuery.isPending) return <Skeleton className="mt-4 h-16 w-full" />;
  if (historyQuery.error) return <Alert type="error" className="mt-4" message={historyQuery.error.message} />;

  const history = [...(historyQuery.data ?? [])].reverse();
  return (
    <div className="mt-4 rounded-panel bg-surface-muted/60 p-4">
      <h3 className="text-[13px] font-bold text-ink-strong">Lịch sử xử lý</h3>
      <ol className="mt-3 space-y-3">
        {history.map((entry, index) => (
          <li key={`${entry.changedAt}-${index}`} className="flex gap-3">
            <span className="flex flex-col items-center">
              <span aria-hidden="true" className={`mt-1 size-2.5 rounded-full ${index === 0 ? 'bg-primary' : 'bg-muted-light'}`} />
              {index < history.length - 1 && <span aria-hidden="true" className="mt-1 w-px flex-1 bg-line" />}
            </span>
            <div className="min-w-0 pb-1">
              <p className="text-[13px] font-medium text-ink">
                {entry.oldStatus === null ? 'Đã gửi hồ sơ tới nhà tuyển dụng' : APPLICATION_STATUS_META[entry.newStatus].label}
              </p>
              {entry.note && <p className="mt-0.5 text-[13px] text-ink-strong">“{entry.note}”</p>}
              <p className="mt-0.5 text-[11px] text-muted tabular-nums">{formatDateTime(entry.changedAt)}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function CandidateApplications() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ApplicationStatus | null>(null);
  const [page, setPage] = useState(0);
  const [historyId, setHistoryId] = useState<number | null>(null);
  const [withdrawing, setWithdrawing] = useState<CandidateApplicationResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const applicationsQuery = useQuery({
    queryKey: applicationKeys.mine(status, page, PAGE_SIZE),
    queryFn: () => applicationApi.listMine(status, page, PAGE_SIZE),
    placeholderData: (previous) => previous,
  });

  const withdraw = useMutation({
    mutationFn: applicationApi.withdraw,
    onSuccess: async () => {
      setNotice(`Đã rút đơn ứng tuyển "${withdrawing?.job.title ?? ''}".`);
      setWithdrawing(null);
      await queryClient.invalidateQueries({ queryKey: applicationKeys.all });
    },
  });

  const actionError = withdraw.error ? extractApiErrors(withdraw.error).generalError : null;
  const result = applicationsQuery.data;
  const applications = result?.items ?? [];

  const tabs: StatusTab<ApplicationStatus>[] = [
    { value: null, label: 'Tất cả' },
    ...APPLICATION_STATUS_ORDER.map((value) => ({ value, label: APPLICATION_STATUS_META[value].label })),
  ];

  return (
    <CandidatePanel
      title="Việc làm đã ứng tuyển"
      description="Theo dõi nhà tuyển dụng đã xử lý hồ sơ của bạn tới đâu."
      action={
        <Link to="/jobs">
          <Button variant="outline" size="sm">
            Tìm việc làm
          </Button>
        </Link>
      }
    >
      <div className="space-y-4">
        {notice && <Alert type="success" message={notice} />}
        {actionError && <Alert type="error" message={actionError} />}

        <StatusTabs
          tabs={tabs}
          value={status}
          onChange={(next) => {
            setStatus(next);
            setPage(0);
            setHistoryId(null);
          }}
        />

        {applicationsQuery.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-32 w-full rounded-panel" />
            <Skeleton className="h-32 w-full rounded-panel" />
          </div>
        ) : applicationsQuery.error ? (
          <Alert type="error" message={applicationsQuery.error.message} />
        ) : applications.length === 0 ? (
          <EmptyState
            title={status === null ? 'Bạn chưa ứng tuyển việc làm nào' : 'Không có đơn ở trạng thái này'}
            description="Tìm việc phù hợp và ứng tuyển chỉ với một CV đã tải lên."
            action={
              <Link to="/candidate/recommendations">
                <Button size="sm">Xem việc làm gợi ý</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {applications.map((application) => {
              const jobOpen = application.job.status === 'PUBLISHED';
              const open = isApplicationOpen(application.status);
              return (
                <JobRowCard
                  key={application.id}
                  title={application.job.title}
                  companyName={application.job.companyName}
                  to={jobOpen ? `/jobs/${application.job.id}` : undefined}
                  muted={application.status === 'WITHDRAWN'}
                  badges={
                    <>
                      <ApplicationStatusBadge status={application.status} />
                      {!jobOpen && (
                        <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs text-muted">
                          Tin {JOB_STATUS_META[application.job.status].label.toLowerCase()}
                        </span>
                      )}
                    </>
                  }
                  meta={
                    <span>
                      Ứng tuyển {formatDate(application.appliedAt)} · CV:{' '}
                      <span className="font-medium text-ink">{application.resume?.originalFilename ?? 'Không còn CV'}</span>
                    </span>
                  }
                  actions={
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-expanded={historyId === application.id}
                        onClick={() => setHistoryId(historyId === application.id ? null : application.id)}
                      >
                        {historyId === application.id ? 'Ẩn lịch sử' : 'Lịch sử xử lý'}
                      </Button>
                      {open && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger hover:bg-danger-soft hover:text-danger"
                          onClick={() => {
                            withdraw.reset();
                            setWithdrawing(application);
                          }}
                        >
                          Rút đơn
                        </Button>
                      )}
                    </>
                  }
                >
                  <ProgressSteps status={application.status} />
                  {historyId === application.id && <ApplicationHistory applicationId={application.id} />}
                </JobRowCard>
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

      <Modal
        open={withdrawing !== null}
        onClose={() => !withdraw.isPending && setWithdrawing(null)}
        title="Rút đơn ứng tuyển"
        description={withdrawing?.job.title}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setWithdrawing(null)} disabled={withdraw.isPending}>
              Hủy
            </Button>
            <Button variant="danger" isLoading={withdraw.isPending} onClick={() => withdrawing && withdraw.mutate(withdrawing.id)}>
              Rút đơn
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Sau khi rút, bạn không thể ứng tuyển lại vào tin này. Nhà tuyển dụng vẫn thấy đơn ở trạng thái Đã rút.
        </p>
      </Modal>
    </CandidatePanel>
  );
}
