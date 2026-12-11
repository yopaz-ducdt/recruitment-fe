import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { reportApi } from '@/services/reportApi';
import { extractApiErrors } from '@/utils/validation';
import type { ReportTargetType } from '@/types/report';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: number;
  targetLabel: string;
}

const TARGET_LABEL: Record<ReportTargetType, string> = {
  JOB: 'tin tuyển dụng',
  COMPANY: 'công ty',
  USER: 'người dùng',
};

export function ReportModal({
  open,
  onClose,
  targetType,
  targetId,
  targetLabel,
}: ReportModalProps) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setReason('');
    setDetails('');
    setFieldError(null);
    setError(null);
    setSuccess(null);
    setIsSubmitting(false);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    reset();
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setFieldError('Vui lòng nhập lý do báo cáo.');
      return;
    }
    if (trimmedReason.length > 120) {
      setFieldError('Lý do tối đa 120 ký tự.');
      return;
    }
    if (details.length > 2000) {
      setFieldError('Chi tiết tối đa 2000 ký tự.');
      return;
    }

    setFieldError(null);
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await reportApi.create({
        targetType,
        targetId,
        reason: trimmedReason,
        details: details.trim() || undefined,
      });
      setSuccess(`Đã gửi báo cáo #${response.id}. Quản trị viên sẽ xem xét.`);
    } catch (err) {
      const extracted = extractApiErrors(err);
      setError(extracted.generalError);
      if (extracted.fieldErrors.reason) setFieldError(extracted.fieldErrors.reason);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Báo cáo vi phạm"
      description={`${TARGET_LABEL[targetType]}: ${targetLabel}`}
      footer={
        <div className="flex justify-end">
          <Button variant="outline" onClick={handleClose} disabled={isSubmitting}>
            {success ? 'Đóng' : 'Hủy'}
          </Button>
        </div>
      }
    >
      {success ? (
        <Alert type="success" title="Đã gửi báo cáo" message={success} />
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          {error && <Alert type="error" message={error} />}
          <Input
            label="Lý do"
            required
            maxLength={120}
            value={reason}
            error={fieldError ?? undefined}
            placeholder="Ví dụ: Thông tin tuyển dụng sai sự thật"
            onChange={(event) => setReason(event.target.value)}
          />
          <Textarea
            label="Chi tiết (tùy chọn)"
            rows={5}
            maxLength={2000}
            value={details}
            hint="Mô tả cụ thể để quản trị viên dễ xác minh."
            placeholder="Bổ sung bằng chứng hoặc mô tả tình huống..."
            onChange={(event) => setDetails(event.target.value)}
          />
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="submit" variant="danger" isLoading={isSubmitting}>
              Gửi báo cáo
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
