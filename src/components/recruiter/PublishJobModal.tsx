import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

interface PublishJobModalProps {
  open: boolean;
  title: string;
  isPending: boolean;
  /** Server error to show inside the dialog. */
  error?: string | null;
  /** Called with `YYYY-MM-DDT23:59:59`, or null to use the system default. */
  onConfirm: (expiresAt: string | null) => void;
  onClose: () => void;
  confirmLabel?: string;
}

const toDateInput = (date: Date): string => {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

const addDays = (days: number): string => toDateInput(new Date(Date.now() + days * 86_400_000));

const QUICK_PICKS = [
  { days: 14, label: '14 ngày' },
  { days: 30, label: '30 ngày' },
  { days: 60, label: '60 ngày' },
];

/** Asks for the job's deadline before PUBLISH. Empty means the admin-configured default. */
export function PublishJobModal({
  open,
  title,
  isPending,
  error,
  onConfirm,
  onClose,
  confirmLabel = 'Đăng tin',
}: PublishJobModalProps) {
  const [date, setDate] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const tomorrow = addDays(1);

  const confirm = () => {
    if (date && date < tomorrow) {
      setFieldError('Hạn nộp phải từ ngày mai trở đi.');
      return;
    }
    setFieldError(null);
    onConfirm(date ? `${date}T23:59:59` : null);
  };

  return (
    <Modal
      open={open}
      onClose={() => !isPending && onClose()}
      title="Đăng tin tuyển dụng"
      description={title}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isPending}>
            Hủy
          </Button>
          <Button isLoading={isPending} onClick={confirm}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-control bg-danger-soft p-3 text-sm text-danger">{error}</p>}
        <div className="flex flex-wrap gap-2">
          {QUICK_PICKS.map((pick) => {
            const value = addDays(pick.days);
            const active = date === value;
            return (
              <button
                key={pick.days}
                type="button"
                onClick={() => setDate(value)}
                className={`rounded-full border px-3 py-1 text-[13px] font-semibold transition-colors ${
                  active ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:border-primary/40'
                }`}
              >
                {pick.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setDate('')}
            className={`rounded-full border px-3 py-1 text-[13px] font-semibold transition-colors ${
              date === '' ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:border-primary/40'
            }`}
          >
            Mặc định hệ thống
          </button>
        </div>
        <Input
          label="Hạn nộp hồ sơ"
          type="date"
          min={tomorrow}
          value={date}
          error={fieldError ?? undefined}
          hint="Để trống thì dùng số ngày mặc định (thường 30 ngày). Tối đa do quản trị viên cấu hình, thường 90 ngày."
          onChange={(event) => setDate(event.target.value)}
        />
      </div>
    </Modal>
  );
}
