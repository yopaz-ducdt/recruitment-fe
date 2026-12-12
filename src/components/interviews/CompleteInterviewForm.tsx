import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';

interface CompleteInterviewFormProps {
  initialFeedback?: string | null;
  isPending: boolean;
  error: string | null;
  onSubmit: (feedback: string | null) => void;
  onCancel: () => void;
}

export function CompleteInterviewForm({
  initialFeedback,
  isPending,
  error,
  onSubmit,
  onCancel,
}: CompleteInterviewFormProps) {
  const [feedback, setFeedback] = useState(initialFeedback ?? '');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (feedback.length > 2000) {
      setFieldError('Nhận xét không được vượt quá 2000 ký tự.');
      return;
    }
    setFieldError(null);
    onSubmit(feedback.trim() || null);
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      {error && <Alert type="error" message={error} />}
      <Textarea
        label="Nhận xét sau phỏng vấn (không bắt buộc)"
        rows={5}
        maxLength={2000}
        value={feedback}
        placeholder="Đánh giá chuyên môn, kỹ năng giao tiếp, mức độ phù hợp với vị trí..."
        error={fieldError ?? undefined}
        hint={`${feedback.length}/2000 ký tự · Chỉ nhà tuyển dụng nhìn thấy nhận xét này.`}
        onChange={(event) => setFeedback(event.target.value)}
      />
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel} disabled={isPending}>
          Hủy
        </Button>
        <Button type="submit" isLoading={isPending}>
          Đánh dấu hoàn thành
        </Button>
      </div>
    </form>
  );
}
