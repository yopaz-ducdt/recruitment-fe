import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { InterviewForm } from '@/components/interviews/InterviewForm';
import { interviewApi, interviewKeys } from '@/services/interviewApi';
import { errorMessage } from '@/utils/validation';
import type {
  CreateInterviewRequest,
  InterviewApplicationRef,
  InterviewResponse,
} from '@/types/interview';

interface InterviewFormModalProps {
  open: boolean;
  initial: InterviewResponse | null;
  application: InterviewApplicationRef | null;
  defaultRound?: number;
  onClose: () => void;
  onSaved?: (interview: InterviewResponse) => void;
}

export function InterviewFormModal({
  open,
  initial,
  application,
  defaultRound,
  onClose,
  onSaved,
}: InterviewFormModalProps) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (values: CreateInterviewRequest) => {
      if (initial) {
        const timeChanged =
          Math.abs(
            new Date(values.scheduledAt).getTime() -
              new Date(initial.scheduledAt).getTime(),
          ) >= 60_000;
        const active =
          initial.status === 'SCHEDULED' || initial.status === 'RESCHEDULED';
        return interviewApi.update(initial.id, {
          ...values,
          ...(timeChanged && active ? { status: 'RESCHEDULED' as const } : {}),
        });
      }
      if (!application) {
        return Promise.reject(new Error('Thiếu hồ sơ ứng tuyển để lên lịch.'));
      }
      return interviewApi.schedule({ application, ...values });
    },
    onSuccess: async (interview) => {
      await queryClient.invalidateQueries({ queryKey: interviewKeys.all });
      onSaved?.(interview);
      onClose();
    },
  });

  const handleClose = () => {
    if (mutation.isPending) return;
    mutation.reset();
    onClose();
  };

  const subject = initial ?? application;
  const description = subject
    ? `${subject.candidateName ?? subject.candidateEmail} · ${subject.jobTitle}`
    : undefined;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={initial ? 'Sửa lịch phỏng vấn' : 'Lên lịch phỏng vấn'}
      description={description}
      size="lg"
    >
      {(initial || application) && (
        <InterviewForm
          key={initial?.id ?? application?.applicationId ?? 'new'}
          initial={initial}
          defaultRound={defaultRound}
          isPending={mutation.isPending}
          error={errorMessage(mutation.error)}
          submitLabel={initial ? 'Lưu thay đổi' : 'Lên lịch phỏng vấn'}
          onSubmit={(values) => mutation.mutate(values)}
          onCancel={handleClose}
        />
      )}
    </Modal>
  );
}
