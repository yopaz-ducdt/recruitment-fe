import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { CandidatePageHeader } from '@/components/candidate/CandidatePageHeader';
import { CandidateSidebarCard } from '@/components/candidate/CandidateSidebarCard';
import { ImageUploadCard } from '@/components/common/ImageUploadCard';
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

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
      <div className="border-b border-line pb-3">
        <h2 className="text-base font-bold text-ink-strong">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-muted">{description}</p>}
      </div>
      <div className="pt-4">{children}</div>
    </section>
  );
}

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
  const [discoverable, setDiscoverable] = useState(initialValue?.discoverable ?? false);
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
      discoverable,
    });
  };

  const errors = { ...fieldErrors, ...localErrors };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {error && <Alert type="error" message={error} />}

      <SectionCard
        title="Thông tin cá nhân"
        description="Thông tin này hiển thị với nhà tuyển dụng khi bạn ứng tuyển."
      >
        <div className="space-y-4">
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
            hint="Tối đa 200 ký tự, giúp nhà tuyển dụng hiểu nhanh về bạn"
            value={headline}
            error={errors.headline}
            onChange={(e) => setHeadline(e.target.value)}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Thông tin liên hệ"
        description="Dùng để nhà tuyển dụng liên hệ khi bạn ứng tuyển thành công."
      >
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

        <label className="mt-4 flex cursor-pointer items-start justify-between gap-4 rounded-panel border border-line p-4">
          <span className="min-w-0">
            <span className="block text-sm font-medium text-ink">
              Cho phép nhà tuyển dụng tìm thấy hồ sơ
            </span>
            <span className="mt-1 block text-xs leading-5 text-muted">
              Khi bật, hồ sơ và CV mặc định của bạn có thể xuất hiện trong danh sách ứng viên phù
              hợp với tin tuyển dụng. Thông tin liên hệ chỉ được chia sẻ khi bạn ứng tuyển.
            </span>
          </span>
          <span className="pt-0.5">
            <input
              type="checkbox"
              role="switch"
              checked={discoverable}
              onChange={(event) => setDiscoverable(event.currentTarget.checked)}
              className="size-5 cursor-pointer accent-primary"
            />
          </span>
        </label>
      </SectionCard>

      <div className="flex items-center justify-end gap-3">
        <Button type="submit" isLoading={isPending} className="rounded-full px-6">
          {initialValue ? 'Lưu hồ sơ' : 'Tạo hồ sơ'}
        </Button>
      </div>
    </form>
  );
}

export function CandidateProfile() {
  const queryClient = useQueryClient();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: candidateKeys.profile(),
    queryFn: candidateApi.getProfile,
    retry: (failureCount, error) => !isProfileMissing(error) && failureCount < 1,
  });

  const preferencesQuery = useQuery({
    queryKey: candidateKeys.preferences(),
    queryFn: candidateApi.getPreferences,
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

  const uploadAvatar = useMutation({
    mutationFn: candidateApi.uploadAvatar,
    onSuccess: (profile) => {
      queryClient.setQueryData(candidateKeys.profile(), profile);
      setAvatarError(null);
      setSavedMessage('Đã cập nhật ảnh đại diện.');
    },
    onError: (err) => {
      setSavedMessage(null);
      setAvatarError(extractApiErrors(err).generalError);
    },
  });

  if (profileQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (profileQuery.error && !profileMissing) {
    return <Alert type="error" message={profileQuery.error.message} />;
  }

  const initialValue = hasProfile ? profileQuery.data : null;

  return (
    <div className="space-y-5">
      <CandidatePageHeader
        title="Hồ sơ ứng viên"
        description="Cập nhật thông tin cá nhân dùng cho hoạt động ứng tuyển của bạn."
      />

      {profileMissing && (
        <Alert
          type="info"
          message="Bạn chưa tạo hồ sơ ứng viên. Điền thông tin bên dưới để tạo hồ sơ."
        />
      )}
      {savedMessage && <Alert type="success" message={savedMessage} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <ProfileForm
          key={initialValue?.userId ?? 'new-profile'}
          initialValue={initialValue}
          isPending={saveProfile.isPending}
          error={formError ?? undefined}
          fieldErrors={fieldErrors}
          onSubmit={(payload) => saveProfile.mutate(payload)}
        />

        <aside className="space-y-4 lg:sticky lg:top-20">
          {initialValue && (
            <ImageUploadCard
              title="Ảnh đại diện"
              description="Ảnh này hiển thị trong hồ sơ ứng viên và giúp nhà tuyển dụng nhận diện bạn."
              imageUrl={initialValue.avatarUrl}
              alt={initialValue.fullName}
              fallback={
                <span className="text-2xl font-bold text-primary">
                  {(initialValue.fullName.trim().charAt(0) || 'U').toUpperCase()}
                </span>
              }
              shape="circle"
              isPending={uploadAvatar.isPending}
              error={avatarError}
              onUpload={(file) => {
                setAvatarError(null);
                setSavedMessage(null);
                uploadAvatar.mutate(file);
              }}
            />
          )}
          <CandidateSidebarCard
            profile={initialValue}
            preferences={preferencesQuery.data ?? null}
          />
        </aside>
      </div>
    </div>
  );
}
