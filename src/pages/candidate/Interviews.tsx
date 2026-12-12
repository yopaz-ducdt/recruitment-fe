import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { CandidatePageHeader } from '@/components/candidate/CandidatePageHeader';
import {
  CandidateResponseBadge,
  InterviewStatusBadge,
  InterviewTypeBadge,
} from '@/components/interviews/InterviewBadges';
import { Pagination } from '@/components/jobs/Pagination';
import { interviewApi, interviewKeys } from '@/services/interviewApi';
import { errorMessage } from '@/utils/validation';
import { INTERVIEW_SCOPE_LABEL, formatInterviewTime } from '@/utils/interviewFormat';
import type { InterviewResponse, InterviewScope } from '@/types/interview';

const PAGE_SIZE = 10;
const SCOPES: InterviewScope[] = ['UPCOMING', 'PAST', 'ALL'];

const canRespond = (interview: InterviewResponse): boolean =>
  (interview.status === 'SCHEDULED' || interview.status === 'RESCHEDULED') &&
  new Date(interview.scheduledAt).getTime() > Date.now();

const emptyMessage = (scope: InterviewScope): string => {
  if (scope === 'UPCOMING') return 'Bạn chưa có buổi phỏng vấn nào sắp tới.';
  if (scope === 'PAST') return 'Chưa có buổi phỏng vấn nào đã qua.';
  return 'Bạn chưa có buổi phỏng vấn nào.';
};

export function CandidateInterviews() {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<InterviewScope>('UPCOMING');
  const [page, setPage] = useState(0);
  const [confirmDeclineId, setConfirmDeclineId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: interviewKeys.mine(scope, page, PAGE_SIZE),
    queryFn: () => interviewApi.listMine({ scope, page, size: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  });

  const respond = useMutation({
    mutationFn: ({
      id,
      response,
    }: {
      id: number;
      response: 'CONFIRMED' | 'DECLINED';
    }) => interviewApi.respond(id, { response }),
    onSuccess: async (interview) => {
      setNotice(
        interview.candidateResponse === 'CONFIRMED'
          ? 'Bạn đã xác nhận tham gia buổi phỏng vấn.'
          : 'Bạn đã từ chối buổi phỏng vấn. Nhà tuyển dụng sẽ nhận được phản hồi này.',
      );
      setConfirmDeclineId(null);
      await queryClient.invalidateQueries({ queryKey: interviewKeys.all });
    },
  });

  const actionError = errorMessage(respond.error);
  const interviews = query.data?.items ?? [];

  return (
    <div className="space-y-5">
      <CandidatePageHeader
        title="Lịch phỏng vấn của tôi"
        description="Xem thời gian, địa điểm hoặc link tham gia và phản hồi lời mời phỏng vấn."
        action={
          <Link to="/candidate/applications">
            <Button variant="outline" size="md">
              Đơn ứng tuyển
            </Button>
          </Link>
        }
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {SCOPES.map((value) => {
          const active = scope === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => {
                setScope(value);
                setPage(0);
                setConfirmDeclineId(null);
                setNotice(null);
              }}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                active
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
              }`}
            >
              {INTERVIEW_SCOPE_LABEL[value]}
            </button>
          );
        })}
      </div>

      {query.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-32 w-full rounded-panel" />
          <Skeleton className="h-32 w-full rounded-panel" />
        </div>
      ) : query.error ? (
        <Alert type="error" message={errorMessage(query.error) ?? ''} />
      ) : interviews.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">
            {emptyMessage(scope)}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted">
            Khi nhà tuyển dụng lên lịch, buổi phỏng vấn sẽ xuất hiện tại đây kèm thời gian và
            địa điểm cụ thể.
          </p>
          <Link to="/candidate/applications" className="mt-4 inline-block">
            <Button size="sm">Xem đơn ứng tuyển</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {interviews.map((interview) => {
              const active = canRespond(interview);
              const confirmed = interview.candidateResponse === 'CONFIRMED';
              const declined = interview.candidateResponse === 'DECLINED';
              const responding =
                respond.isPending && respond.variables?.id === interview.id;

              return (
                <Card key={interview.id} padding="sm" className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-bold text-ink-strong">
                          {interview.title}
                        </span>
                        <InterviewStatusBadge status={interview.status} />
                        <InterviewTypeBadge type={interview.interviewType} />
                        {interview.status !== 'CANCELLED' && (
                          <CandidateResponseBadge
                            response={interview.candidateResponse}
                          />
                        )}
                      </div>
                      <p className="text-[13px] font-medium text-ink">
                        {interview.jobTitle} · {interview.companyName}
                      </p>
                      <p className="text-[12px] text-muted">
                        Vòng {interview.roundNumber} ·{' '}
                        {formatInterviewTime(
                          interview.scheduledAt,
                          interview.durationMinutes,
                        )}
                      </p>
                      <p className="break-all text-[12px] text-muted">
                        {interview.interviewType === 'ONLINE' ? 'Link tham gia: ' : 'Địa điểm: '}
                        {interview.locationOrUrl}
                      </p>
                      {interview.note && (
                        <p className="whitespace-pre-line rounded-panel bg-surface-muted/70 p-2.5 text-[12px] leading-5 text-ink">
                          {interview.note}
                        </p>
                      )}
                    </div>

                    {interview.interviewType === 'ONLINE' &&
                      interview.locationOrUrl &&
                      confirmed &&
                      /^https?:\/\//i.test(interview.locationOrUrl) && (
                        <a
                          href={interview.locationOrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 shrink-0 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover"
                        >
                          Tham gia phỏng vấn
                        </a>
                      )}
                  </div>

                  {active && (
                    <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                      <Button
                        size="sm"
                        variant={confirmed ? 'ghost' : 'primary'}
                        disabled={confirmed || respond.isPending}
                        isLoading={responding && respond.variables?.response === 'CONFIRMED'}
                        onClick={() =>
                          respond.mutate({ id: interview.id, response: 'CONFIRMED' })
                        }
                      >
                        {confirmed ? 'Đã xác nhận tham gia' : 'Xác nhận tham gia'}
                      </Button>
                      {!declined && confirmDeclineId !== interview.id && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={respond.isPending}
                          onClick={() => setConfirmDeclineId(interview.id)}
                        >
                          Từ chối
                        </Button>
                      )}
                    </div>
                  )}

                  {active && confirmDeclineId === interview.id && (
                    <div className="rounded-panel border border-danger/30 bg-danger-soft p-3">
                      <p className="text-[12px] font-medium text-danger">
                        Từ chối buổi phỏng vấn này? Nhà tuyển dụng sẽ nhận được phản hồi của
                        bạn.
                      </p>
                      <div className="mt-2 flex gap-2">
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={respond.isPending && !responding}
                          isLoading={responding}
                          onClick={() =>
                            respond.mutate({ id: interview.id, response: 'DECLINED' })
                          }
                        >
                          Xác nhận từ chối
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDeclineId(null)}
                        >
                          Quay lại
                        </Button>
                      </div>
                    </div>
                  )}

                  {declined && (
                    <p className="text-[12px] font-medium text-danger">
                      Bạn đã từ chối buổi phỏng vấn này. Hãy liên hệ nhà tuyển dụng nếu muốn
                      thay đổi.
                    </p>
                  )}

                  {interview.status === 'CANCELLED' && (
                    <p className="text-[12px] text-muted">
                      Buổi phỏng vấn đã bị nhà tuyển dụng hủy.
                    </p>
                  )}

                  {interview.status === 'COMPLETED' && (
                    <p className="text-[12px] text-muted">
                      Buổi phỏng vấn đã diễn ra. Nhà tuyển dụng sẽ liên hệ với bạn về kết quả.
                    </p>
                  )}
                </Card>
              );
            })}
          </div>

          <Pagination
            page={query.data?.page ?? 0}
            totalPages={query.data?.totalPages ?? 1}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
