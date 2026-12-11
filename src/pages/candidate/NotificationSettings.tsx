import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { candidateApi, candidateKeys } from '@/services/candidateApi';
import { useAuth } from '@/hooks/useAuth';
import { notificationCenterPath } from '@/utils/notificationFormat';
import type {
  NotificationSettingsResponse,
  UpdateNotificationSettingsRequest,
} from '@/types/candidate';
import { extractApiErrors } from '@/utils/validation';

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-panel border border-line p-4">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="mt-1 block text-xs leading-5 text-muted">{description}</span>
      </span>
      <span className="pt-0.5">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.currentTarget.checked)}
          className="size-5 cursor-pointer accent-primary"
        />
      </span>
    </label>
  );
}

function SettingsForm({
  initialValue,
  isPending,
  error,
  onSubmit,
}: {
  initialValue: NotificationSettingsResponse;
  isPending: boolean;
  error?: string;
  onSubmit: (payload: UpdateNotificationSettingsRequest) => void;
}) {
  const [form, setForm] = useState<UpdateNotificationSettingsRequest>({
    emailEnabled: initialValue.emailEnabled,
    inAppEnabled: initialValue.inAppEnabled,
    jobRecommendationsEnabled: initialValue.jobRecommendationsEnabled,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <Card>
      {error && <Alert type="error" message={error} className="mb-5" />}
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-3">
          <ToggleRow
            label="Thông báo qua email"
            description="Nhận email về kết quả duyệt công ty và yêu cầu gia nhập. Email xác thực và đặt lại mật khẩu luôn được gửi."
            checked={form.emailEnabled}
            onChange={(next) => setForm((prev) => ({ ...prev, emailEnabled: next }))}
          />
          <ToggleRow
            label="Thông báo trong ứng dụng"
            description="Hiển thị thông báo trong trung tâm thông báo của ứng dụng."
            checked={form.inAppEnabled}
            onChange={(next) => setForm((prev) => ({ ...prev, inAppEnabled: next }))}
          />
          <ToggleRow
            label="Gợi ý việc làm"
            description="Nhận gợi ý việc làm phù hợp dựa trên hồ sơ và nguyện vọng của bạn."
            checked={form.jobRecommendationsEnabled}
            onChange={(next) =>
              setForm((prev) => ({ ...prev, jobRecommendationsEnabled: next }))
            }
          />
        </div>

        <Button type="submit" isLoading={isPending}>
          Lưu cài đặt
        </Button>
      </form>
    </Card>
  );
}

export function NotificationSettings() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const settingsQuery = useQuery({
    queryKey: candidateKeys.notificationSettings(),
    queryFn: candidateApi.getNotificationSettings,
  });

  const saveSettings = useMutation({
    mutationFn: candidateApi.saveNotificationSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(candidateKeys.notificationSettings(), settings);
      setSaveError(null);
      setSavedMessage('Đã lưu cài đặt thông báo.');
    },
    onError: (error) => {
      setSavedMessage(null);
      setSaveError(extractApiErrors(error).generalError);
    },
  });

  if (settingsQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (settingsQuery.error) {
    return <Alert type="error" message={settingsQuery.error.message} />;
  }

  const settings = settingsQuery.data;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Cài đặt tài khoản
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Cài đặt thông báo</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Chọn cách bạn muốn nhận thông báo từ hệ thống.
        </p>
        {user && (
          <Link
            to={notificationCenterPath[user.role]}
            className="mt-2 inline-block text-sm font-semibold text-primary hover:text-primary-strong"
          >
            Mở trung tâm thông báo →
          </Link>
        )}
      </header>

      {settings.updatedAt === null && (
        <Alert
          type="info"
          message="Bạn chưa lưu cài đặt nào. Tất cả thông báo đang được bật theo mặc định."
        />
      )}
      {savedMessage && <Alert type="success" message={savedMessage} />}

      <SettingsForm
        key={settings.updatedAt ?? 'new-settings'}
        initialValue={settings}
        isPending={saveSettings.isPending}
        error={saveError ?? undefined}
        onSubmit={(payload) => {
          setSavedMessage(null);
          saveSettings.mutate(payload);
        }}
      />
    </div>
  );
}
