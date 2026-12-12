import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { CandidateResponseBadge, InterviewStatusBadge, InterviewTypeBadge } from './InterviewBadges';
import { CompleteInterviewForm } from './CompleteInterviewForm';
import { InterviewForm } from './InterviewForm';
import { interviewApi, interviewKeys } from '@/services/interviewApi';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { errorMessage } from '@/utils/validation';
import { formatInterviewTime } from '@/utils/interviewFormat';
import type { RecruiterApplicationResponse } from '@/types/application';
import type {
  CreateInterviewRequest,
  InterviewApplicationRef,
  InterviewResponse,
} from '@/types/interview';

type Mode = 'list' | 'create' | 'edit' | 'complete';

interface ApplicationInterviewsModalProps {
  open: boolean;
  application: RecruiterApplicationResponse | null;
  jobTitle: string;
  onClose: () => void;
}

const isActive = (interview: InterviewResponse): boolean =>
  interview.status === 'SCHEDULED' || interview.status === 'RESCHEDULED';

export function ApplicationInterviewsModal({
  open,
  application,
  jobTitle,
  onClose,
}: ApplicationInterviewsModalProps) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('list');
  const [selected, setSelected] = useState<InterviewResponse | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const companyQuery = useQuery({
    queryKey: foundationKeys.company(),
    queryFn: foundationApi.getMyCompany,
    enabled: open,
    retry: false,
  });

  const applicationRef: InterviewApplicationRef | null = application
    ? {
        applicationId: application.id,
        candidateId: application.candidate.userId,
        candidateName: application.candidate.fullName,
        candidateEmail: application.candidate.email,
        jobId: application.jobId,
        jobTitle,
        companyName: companyQuery.data?.name ?? '',
      }
    : null;

  const interviewsQuery = useQuery({
    queryKey: interviewKeys.application(application?.id ?? 0),
    queryFn: () => interviewApi.listForApplication(application!.id),
    enabled: open && application !== null,
  });

  const interviews = interviewsQuery.data ?? [];
  const nextRound =
    interviews.reduce((max, interview) => Math.max(max, interview.roundNumber), 0) + 1;
  const applicationClosed =
    application?.status === 'HIRED' ||
    application?.status === 'REJECTED' ||
    application?.status === 'WITHDRAWN';

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: interviewKeys.all });
  };

  const saveMutation = useMutation({
    mutationFn: (values: CreateInterviewRequest) => {
      if (mode === 'edit' && selected) {
        const timeChanged =
          Math.abs(
            new Date(values.scheduledAt).getTime() -
              new Date(selected.scheduledAt).getTime(),
          ) >= 60_000;
        return interviewApi.update(selected.id, {
          ...values,
          ...(timeChanged && isActive(selected)
            ? { status: 'RESCHEDULED' as const }
            : {}),
        });
      }
      if (!applicationRef) {
        return Promise.reject(new Error('Thiếu hồ sơ ứng tuyển để lên lịch.'));
      }
      return interviewApi.schedule({ application: applicationRef, ...values });
    },
    onSuccess: async () => {
      setNotice(
        mode === 'edit'
          ? 'Đã cập nhật lịch phỏng vấn.'
          : 'Đã lên lịch phỏng vấn và gửi thông báo tới ứng viên.',
      );
      setMode('list');
      setSelected(null);
      await invalidate();
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, feedback }: { id: number; feedback: string | null }) =>
      interviewApi.complete(id, feedback),
    onSuccess: async (interview) => {
      setNotice(`Đã đánh dấu hoàn thành buổi “${interview.title}”.`);
      setMode('list');
      setSelected(null);
      await invalidate();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: interviewApi.cancel,
    onSuccess: async (interview) => {
      setNotice(`Đã hủy buổi “${interview.title}”.`);
      setConfirmCancelId(null);
      await invalidate();
    },
  });

  const isBusy =
    saveMutation.isPending || completeMutation.isPending || cancelMutation.isPending;

  const handleClose = () => {
    if (isBusy) return;
    saveMutation.reset();
    completeMutation.reset();
    cancelMutation.reset();
    setMode('list');
    setSelected(null);
    setConfirmCancelId(null);
    setNotice(null);
    onClose();
  };

  const backToList = () => {
    if (isBusy) return;
    saveMutation.reset();
    completeMutation.reset();
    setMode('list');
    setSelected(null);
  };

  const startCreate = () => {
    if (applicationClosed) return;
    saveMutation.reset();
    setSelected(null);
    setMode('create');
  };

  const startEdit = (interview: InterviewResponse) => {
    saveMutation.reset();
    setSelected(interview);
    setMode('edit');
  };

  const startComplete = (interview: InterviewResponse) => {
    completeMutation.reset();
    setSelected(interview);
    setMode('complete');
  };

  const actionError =
    errorMessage(saveMutation.error) ??
    errorMessage(completeMutation.error) ??
    errorMessage(cancelMutation.error);

  const description = application
    ? `${application.candidate.fullName ?? application.candidate.email} · ${jobTitle}`
    : undefined;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Lịch phỏng vấn"
      description={description}
      size="lg"
      footer={
        mode === 'list' ? (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={handleClose}>
              Đóng
            </Button>
            <Button onClick={startCreate} disabled={!applicationRef || applicationClosed}>
              + Lên lịch mới
            </Button>
          </div>
        ) : undefined
      }
    >
      {mode === 'create' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-ink-strong">Lên lịch buổi mới</h3>
            <Button size="sm" variant="ghost" onClick={backToList}>
              Quay lại
            </Button>
          </div>
          <InterviewForm
            key="create"
            defaultRound={nextRound}
            isPending={saveMutation.isPending}
            error={errorMessage(saveMutation.error)}
            submitLabel="Lên lịch phỏng vấn"
            onSubmit={(values) => saveMutation.mutate(values)}
            onCancel={backToList}
          />
        </div>
      )}

      {mode === 'edit' && selected && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-ink-strong">Sửa lịch phỏng vấn</h3>
            <Button size="sm" variant="ghost" onClick={backToList}>
              Quay lại
            </Button>
          </div>
          <InterviewForm
            key={selected.id}
            initial={selected}
            isPending={saveMutation.isPending}
            error={errorMessage(saveMutation.error)}
            submitLabel="Lưu thay đổi"
            onSubmit={(values) => saveMutation.mutate(values)}
            onCancel={backToList}
          />
        </div>
      )}

      {mode === 'complete' && selected && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-ink-strong">
              Hoàn thành buổi phỏng vấn
            </h3>
            <Button size="sm" variant="ghost" onClick={backToList}>
              Quay lại
            </Button>
          </div>
          <p className="text-[13px] leading-6 text-muted">
            {selected.title} · {formatInterviewTime(selected.scheduledAt, selected.durationMinutes)}
          </p>
          <CompleteInterviewForm
            initialFeedback={selected.feedback}
            isPending={completeMutation.isPending}
            error={errorMessage(completeMutation.error)}
            onSubmit={(feedback) =>
              completeMutation.mutate({ id: selected.id, feedback })
            }
            onCancel={backToList}
          />
        </div>
      )}

      {mode === 'list' && (
        <div className="space-y-4">
          {notice && <Alert type="success" message={notice} />}
          {actionError && <Alert type="error" message={actionError} />}
          {applicationClosed ? (
            <Alert
              type="warning"
              message="Đơn ứng tuyển đã kết thúc. Bạn vẫn xem được lịch sử phỏng vấn nhưng không thể tạo buổi mới."
            />
          ) : (
            application &&
            application.status !== 'INTERVIEWING' && (
              <Alert
                type="info"
                message="Đơn ứng tuyển chưa ở trạng thái Phỏng vấn. Sau khi lên lịch, hãy cập nhật trạng thái đơn để quy trình tuyển dụng nhất quán."
              />
            )
          )}

          {interviewsQuery.isPending ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-28 w-full rounded-panel" />
              <Skeleton className="h-28 w-full rounded-panel" />
            </div>
          ) : interviewsQuery.error ? (
            <Alert type="error" message={errorMessage(interviewsQuery.error) ?? ''} />
          ) : interviews.length === 0 ? (
            <Card className="py-8 text-center">
              <h3 className="text-sm font-semibold text-ink-strong">
                Chưa có buổi phỏng vấn nào
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-[13px] leading-6 text-muted">
                Lên lịch buổi đầu tiên để ứng viên nhận được thời gian và địa điểm cụ thể.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {interviews.map((interview) => (
                <Card key={interview.id} padding="sm" className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-bold text-ink-strong">
                      {interview.title}
                    </span>
                    <InterviewStatusBadge status={interview.status} />
                    <InterviewTypeBadge type={interview.interviewType} />
                    {isActive(interview) && (
                      <CandidateResponseBadge response={interview.candidateResponse} />
                    )}
                  </div>
                  <p className="text-[12px] text-muted">
                    Vòng {interview.roundNumber} ·{' '}
                    {formatInterviewTime(interview.scheduledAt, interview.durationMinutes)}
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

                  {isActive(interview) && confirmCancelId !== interview.id && (
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => startEdit(interview)}>
                        Sửa
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => startComplete(interview)}>
                        Hoàn thành
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmCancelId(interview.id)}
                      >
                        Hủy
                      </Button>
                    </div>
                  )}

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
          )}
        </div>
      )}
    </Modal>
  );
}
