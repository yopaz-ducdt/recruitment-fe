import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/jobs/Pagination';
import {
  CandidateResponseBadge,
  InterviewStatusBadge,
  InterviewTypeBadge,
} from '@/components/interviews/InterviewBadges';
import { CompleteInterviewForm } from '@/components/interviews/CompleteInterviewForm';
import { InterviewFormModal } from '@/components/interviews/InterviewFormModal';
import { interviewApi, interviewKeys } from '@/services/interviewApi';
import { errorMessage } from '@/utils/validation';
import { INTERVIEW_SCOPE_LABEL, formatInterviewTime } from '@/utils/interviewFormat';
import type { InterviewResponse, InterviewScope } from '@/types/interview';

const PAGE_SIZE = 10;
const SCOPES: InterviewScope[] = ['UPCOMING', 'PAST', 'ALL'];

const isActive = (interview: InterviewResponse): boolean =>
  interview.status === 'SCHEDULED' || interview.status === 'RESCHEDULED';

const emptyMessage = (scope: InterviewScope): string => {
  if (scope === 'UPCOMING') return 'Không có buổi phỏng vấn nào sắp tới.';
  if (scope === 'PAST') return 'Chưa có buổi phỏng vấn nào đã qua.';
  return 'Chưa có buổi phỏng vấn nào.';
};

export function RecruiterInterviews() {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<InterviewScope>('UPCOMING');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<InterviewResponse | null>(null);
  const [completing, setCompleting] = useState<InterviewResponse | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: interviewKeys.recruiterList(scope, page, PAGE_SIZE),
    queryFn: () => interviewApi.listRecruiter({ scope, page, size: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: interviewKeys.all });
  };

  const cancelMutation = useMutation({
    mutationFn: interviewApi.cancel,
    onSuccess: async (interview) => {
      setNotice(`Đã hủy buổi “${interview.title}”.`);
      setConfirmCancelId(null);
      await invalidate();
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, feedback }: { id: number; feedback: string | null }) =>
      interviewApi.complete(id, feedback),
    onSuccess: async (interview) => {
      setNotice(`Đã đánh dấu hoàn thành buổi “${interview.title}”.`);
      setCompleting(null);
      await invalidate();
    },
  });

  const actionError = errorMessage(cancelMutation.error) ?? errorMessage(completeMutation.error);
  const interviews = query.data?.items ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Không gian nhà tuyển dụng
          </p>
          <h1 className="mt-2 text-[26px] font-bold leading-8 text-ink-strong sm:text-3xl">
            Lịch phỏng vấn
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Theo dõi lịch sắp tới, phản hồi của ứng viên và kết quả từng buổi phỏng vấn.
          </p>
        </div>
        <Link to="/recruiter/applicants">
          <Button variant="outline" size="md">
            Lên lịch từ hồ sơ ứng viên
          </Button>
        </Link>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {actionError && !completing && <Alert type="error" message={actionError} />}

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
                setConfirmCancelId(null);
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
            Mở hồ sơ ứng viên trong mục Ứng viên và chọn “Lịch phỏng vấn” để tạo buổi mới.
          </p>
          <Link to="/recruiter/applicants" className="mt-4 inline-block">
            <Button size="sm">Đi tới hồ sơ ứng viên</Button>
          </Link>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {interviews.map((interview) => (
              <Card key={interview.id} padding="sm" className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-bold text-ink-strong">
                        {interview.title}
                      </span>
                      <InterviewStatusBadge status={interview.status} />
                      <InterviewTypeBadge type={interview.interviewType} />
                      {isActive(interview) && (
                        <CandidateResponseBadge response={interview.candidateResponse} />
                      )}
                    </div>
                    <p className="text-[13px] font-medium text-ink">
                      {interview.candidateName ?? interview.candidateEmail} · {interview.jobTitle}
                    </p>
                    <p className="text-[12px] text-muted">
                      Vòng {interview.roundNumber} ·{' '}
                      {formatInterviewTime(
                        interview.scheduledAt,
                        interview.durationMinutes,
                      )}
                    </p>
                    <p className="break-all text-[12px] text-muted">
                      {interview.interviewType === 'ONLINE' ? 'Link: ' : 'Địa điểm: '}
                      {interview.locationOrUrl}
                    </p>
                    {interview.note && (
                      <p className="whitespace-pre-line rounded-panel bg-surface-muted/70 p-2.5 text-[12px] leading-5 text-ink">
                        {interview.note}
                      </p>
                    )}
                    {interview.feedback && (
                      <p className="whitespace-pre-line rounded-panel bg-success-soft/60 p-2.5 text-[12px] leading-5 text-ink">
                        <span className="font-semibold">Nhận xét: </span>
                        {interview.feedback}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 sm:shrink-0 sm:justify-end">
                    {interview.interviewType === 'ONLINE' &&
                      interview.locationOrUrl &&
                      /^https?:\/\//i.test(interview.locationOrUrl) && (
                        <a
                          href={interview.locationOrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center rounded-control border border-primary px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
                        >
                          Mở link
                        </a>
                      )}
                    {isActive(interview) && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditing(interview)}
                        >
                          Sửa
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setCompleting(interview)}
                        >
                          Hoàn thành
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmCancelId(interview.id)}
                        >
                          Hủy
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {confirmCancelId === interview.id && (
                  <div className="rounded-panel border border-danger/30 bg-danger-soft p-3">
                    <p className="text-[12px] font-medium text-danger">
                      Hủy buổi phỏng vấn này? Ứng viên sẽ thấy trạng thái đã hủy.
                    </p>
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        isLoading={
                          cancelMutation.isPending &&
                          cancelMutation.variables === interview.id
                        }
                        onClick={() => cancelMutation.mutate(interview.id)}
                      >
                        Xác nhận hủy
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmCancelId(null)}
                      >
                        Giữ lịch
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>

          <Pagination
            page={query.data?.page ?? 0}
            totalPages={query.data?.totalPages ?? 1}
            onChange={setPage}
          />
        </>
      )}

      <InterviewFormModal
        open={editing !== null}
        initial={editing}
        application={null}
        onClose={() => setEditing(null)}
        onSaved={() => setNotice('Đã cập nhật lịch phỏng vấn.')}
      />

      <Modal
        open={completing !== null}
        onClose={() => {
          if (!completeMutation.isPending) setCompleting(null);
        }}
        title="Hoàn thành buổi phỏng vấn"
        description={
          completing
            ? `${completing.candidateName ?? completing.candidateEmail} · ${completing.title}`
            : undefined
        }
        size="md"
      >
        {completing && (
          <CompleteInterviewForm
            initialFeedback={completing.feedback}
            isPending={completeMutation.isPending}
            error={errorMessage(completeMutation.error)}
            onSubmit={(feedback) =>
              completeMutation.mutate({ id: completing.id, feedback })
            }
            onCancel={() => setCompleting(null)}
          />
        )}
      </Modal>
    </div>
  );
}
