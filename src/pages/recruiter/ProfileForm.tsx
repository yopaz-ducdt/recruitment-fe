import type { FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormSection } from '@/components/recruiter/FormSection';
import type { RecruiterProfileResponse, UpdateRecruiterProfileRequest } from '@/types/foundation';

interface ProfileFormProps {
  initialValue: RecruiterProfileResponse;
  isPending: boolean;
  error?: string;
  fieldErrors: Record<string, string>;
  onSubmit: (payload: UpdateRecruiterProfileRequest) => void;
}

export function ProfileForm({ initialValue, isPending, error, fieldErrors, onSubmit }: ProfileFormProps) {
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
    <form onSubmit={handleSubmit} noValidate>
      <FormSection title="Thông tin liên hệ" description="Ứng viên thấy ai đang phản hồi hồ sơ của họ.">
        <fieldset disabled={isPending} className="space-y-4">
          {error && <Alert type="error" message={error} />}
          <Input label="Email đăng nhập" value={initialValue.email} disabled readOnly hint="Đổi email không hỗ trợ trên hệ thống." />
          <Input
            name="fullName"
            label="Họ và tên"
            required
            maxLength={150}
            autoComplete="name"
            defaultValue={initialValue.fullName}
            error={fieldErrors.fullName}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              name="jobTitle"
              label="Chức vụ"
              maxLength={120}
              defaultValue={initialValue.jobTitle ?? ''}
              error={fieldErrors.jobTitle}
              placeholder="VD: Chuyên viên tuyển dụng"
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
          <div className="flex justify-end border-t border-line pt-4">
            <Button type="submit" isLoading={isPending}>
              Lưu hồ sơ
            </Button>
          </div>
        </fieldset>
      </FormSection>
    </form>
  );
}
