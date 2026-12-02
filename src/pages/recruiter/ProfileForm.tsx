import type { FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import type {
  RecruiterProfileResponse,
  UpdateRecruiterProfileRequest,
} from '@/types/foundation';

interface ProfileFormProps {
  initialValue: RecruiterProfileResponse;
  isPending: boolean;
  error?: string;
  fieldErrors: Record<string, string>;
  onSubmit: (payload: UpdateRecruiterProfileRequest) => void;
}

export function ProfileForm({
  initialValue,
  isPending,
  error,
  fieldErrors,
  onSubmit,
}: ProfileFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      fullName: String(formData.get('fullName') ?? '').trim(),
      jobTitle: String(formData.get('jobTitle') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
    });
  };

  return (
    <Card>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-ai">Nhà tuyển dụng</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">Hồ sơ của bạn</h2>
        <p className="mt-1 text-sm text-muted">
          Thông tin liên hệ để ứng viên biết ai sẽ phản hồi họ.
        </p>
      </div>

      <dl className="mb-5 space-y-2 rounded-panel bg-surface-muted p-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Email</dt>
          <dd className="break-all text-right text-ink">{initialValue.email}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Công ty</dt>
          <dd className="text-right text-ink">{initialValue.company.name}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Vai trò</dt>
          <dd className="text-right text-ink">{initialValue.membershipRole}</dd>
        </div>
      </dl>

      {error && <Alert type="error" message={error} className="mb-5" />}

      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        <Input
          name="fullName"
          label="Họ và tên"
          required
          maxLength={150}
          autoComplete="name"
          defaultValue={initialValue.fullName}
          error={fieldErrors.fullName}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="jobTitle"
            label="Chức danh"
            maxLength={120}
            defaultValue={initialValue.jobTitle ?? ''}
            error={fieldErrors.jobTitle}
            placeholder="e.g. Talent Acquisition Partner"
          />
          <Input
            name="phone"
            label="Số điện thoại"
            type="tel"
            maxLength={30}
            autoComplete="tel"
            defaultValue={initialValue.phone ?? ''}
            error={fieldErrors.phone}
          />
        </div>
        <Button type="submit" isLoading={isPending}>
          Lưu hồ sơ
        </Button>
      </form>
    </Card>
  );
}
