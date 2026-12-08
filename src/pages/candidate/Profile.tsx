import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { candidateApi, candidateKeys } from '@/services/candidateApi';
import type { ApiErrorResponse } from '@/types/api';
import type {
  CandidateProfileResponse,
  UpdateCandidateProfileRequest,
} from '@/types/candidate';
import { extractApiErrors, validatePhone } from '@/utils/validation';

const isProfileMissing = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) &&
  error.response?.status === 404 &&
  error.response.data?.code === 'CANDIDATE_PROFILE_NOT_FOUND';

function ProfileForm({
  initialValue,
  isPending,
  error,
  fieldErrors,
  onSubmit,
}: {
  initialValue: CandidateProfileResponse | null;
  isPending: boolean;
  error?: string;
  fieldErrors: Record<string, string>;
  onSubmit: (payload: UpdateCandidateProfileRequest) => void;
}) {
  const [fullName, setFullName] = useState(initialValue?.fullName ?? '');
  const [headline, setHeadline] = useState(initialValue?.headline ?? '');
  const [phone, setPhone] = useState(initialValue?.phone ?? '');
  const [address, setAddress] = useState(initialValue?.address ?? '');
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    if (!fullName.trim()) {
      errors.fullName = 'Họ tên không được để trống.';
    } else if (fullName.trim().length > 150) {
      errors.fullName = 'Họ tên tối đa 150 ký tự.';
    }
    const phoneErr = validatePhone(phone);
    if (phoneErr) errors.phone = phoneErr;
    if (headline.trim().length > 200) {
      errors.headline = 'Tiêu đề hồ sơ tối đa 200 ký tự.';
    }
    if (address.trim().length > 250) {
      errors.address = 'Địa chỉ tối đa 250 ký tự.';
    }
    if (Object.keys(errors).length > 0) {
      setLocalErrors(errors);
      return;
    }
    setLocalErrors({});
    onSubmit({
      fullName: fullName.trim(),
      headline: headline.trim(),
      phone: phone.trim(),
      address: address.trim(),
    });
  };

  const errors = { ...fieldErrors, ...localErrors };

  return (
    <Card>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Hồ sơ</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">
          {initialValue ? 'Thông tin cá nhân' : 'Tạo hồ sơ ứng viên'}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Thông tin này hiển thị với nhà tuyển dụng khi bạn ứng tuyển.
        </p>
      </div>

      {error && <Alert type="error" message={error} className="mb-5" />}

      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        <Input
          label="Họ và tên"
          name="fullName"
          required
          autoComplete="name"
          maxLength={150}
          value={fullName}
          error={errors.fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Input
          label="Tiêu đề hồ sơ"
          name="headline"
          maxLength={200}
          placeholder="e.g. Frontend Engineer với 3 năm kinh nghiệm React"
          hint="Tối đa 200 ký tự"
          value={headline}
          error={errors.headline}
          onChange={(e) => setHeadline(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Số điện thoại"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            value={phone}
            error={errors.phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input
            label="Địa chỉ"
            name="address"
            autoComplete="street-address"
            maxLength={250}
            value={address}
            error={errors.address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>
        <Button type="submit" isLoading={isPending}>
          {initialValue ? 'Lưu hồ sơ' : 'Tạo hồ sơ'}
        </Button>
      </form>
    </Card>
  );
}

export function CandidateProfile() {
  const queryClient = useQueryClient();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: candidateKeys.profile(),
    queryFn: candidateApi.getProfile,
    retry: (failureCount, error) => !isProfileMissing(error) && failureCount < 1,
  });

  const hasProfile = profileQuery.isSuccess;
  const profileMissing = isProfileMissing(profileQuery.error);

  const saveProfile = useMutation({
    mutationFn: candidateApi.saveProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(candidateKeys.profile(), profile);
      setFormError(null);
      setFieldErrors({});
      setSavedMessage('Đã lưu hồ sơ ứng viên.');
    },
    onError: (err) => {
      const extracted = extractApiErrors(err);
      setFormError(extracted.generalError);
      setFieldErrors(extracted.fieldErrors);
    },
  });

  if (profileQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (profileQuery.error && !profileMissing) {
    return <Alert type="error" message={profileQuery.error.message} />;
  }

  const initialValue = hasProfile ? profileQuery.data : null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Không gian ứng viên
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Hồ sơ ứng viên</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Cập nhật thông tin cá nhân dùng cho hoạt động ứng tuyển của bạn.
        </p>
      </header>

      {profileMissing && (
        <Alert
          type="info"
          message="Bạn chưa tạo hồ sơ ứng viên. Điền thông tin bên dưới để tạo hồ sơ."
        />
      )}
      {savedMessage && <Alert type="success" message={savedMessage} />}

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <ProfileForm
          key={initialValue?.updatedAt ?? 'new-profile'}
          initialValue={initialValue}
          isPending={saveProfile.isPending}
          error={formError ?? undefined}
          fieldErrors={fieldErrors}
          onSubmit={(payload) => saveProfile.mutate(payload)}
        />

        <Card>
          <h2 className="text-sm font-semibold text-ink">Tài khoản</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Email</dt>
              <dd className="mt-0.5 break-all text-ink">
                {initialValue?.email ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Trạng thái hồ sơ</dt>
              <dd className="mt-0.5 text-ink">
                {initialValue ? 'Đã tạo' : 'Chưa tạo'}
              </dd>
            </div>
            {initialValue?.updatedAt && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted">Cập nhật</dt>
                <dd className="mt-0.5 text-ink">
                  {new Date(initialValue.updatedAt).toLocaleString('vi-VN')}
                </dd>
              </div>
            )}
          </dl>
        </Card>
      </div>
    </div>
  );
}
