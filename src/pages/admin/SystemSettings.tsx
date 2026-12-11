import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { adminOpsApi, adminOpsKeys } from '@/services/adminOpsApi';
import { extractApiErrors } from '@/utils/validation';
import { formatDateTime } from '@/utils/jobFormat';
import type { SystemSettingResponse } from '@/types/adminOps';

const SETTING_META: Record<string, { label: string; hint: string }> = {
  site_name: { label: 'Tên hệ thống', hint: 'Hiển thị trên tiêu đề và email.' },
  default_job_publish_days: {
    label: 'Số ngày đăng tin mặc định',
    hint: 'Áp dụng khi nhà tuyển dụng không chọn hạn đăng.',
  },
  max_job_publish_days: {
    label: 'Số ngày đăng tin tối đa',
    hint: 'Giới hạn hạn đăng tin xa nhất.',
  },
  max_resume_file_size_mb: {
    label: 'Dung lượng CV tối đa (MB)',
    hint: 'Giới hạn kích thước file PDF/DOCX.',
  },
  max_active_resumes: {
    label: 'Số CV tối đa mỗi ứng viên',
    hint: 'Số CV chưa xóa được lưu đồng thời.',
  },
};

function SettingRow({
  setting,
  isSaving,
  onSave,
}: {
  setting: SystemSettingResponse;
  isSaving: boolean;
  onSave: (value: string | number) => void;
}) {
  const [value, setValue] = useState(String(setting.value));
  const [error, setError] = useState<string | null>(null);
  const meta = SETTING_META[setting.key];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (setting.valueType === 'INTEGER') {
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
        setError('Giá trị phải là số nguyên từ 1 đến 10000.');
        return;
      }
      setError(null);
      onSave(parsed);
      return;
    }
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 120) {
      setError('Giá trị văn bản từ 1 đến 120 ký tự.');
      return;
    }
    setError(null);
    onSave(trimmed);
  };

  return (
    <form
      className="rounded-panel border border-line p-4"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{meta?.label ?? setting.key}</p>
          <p className="mt-0.5 font-mono text-[11px] text-muted">{setting.key}</p>
          <p className="mt-1 text-[12px] leading-5 text-muted">{meta?.hint}</p>
        </div>
        <span className="shrink-0 text-[11px] text-muted">
          {setting.updatedAt
            ? `Cập nhật ${formatDateTime(setting.updatedAt)}`
            : 'Đang dùng giá trị mặc định'}
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Input
            label={setting.valueType === 'INTEGER' ? 'Giá trị số' : 'Giá trị văn bản'}
            type={setting.valueType === 'INTEGER' ? 'number' : 'text'}
            min={setting.valueType === 'INTEGER' ? 1 : undefined}
            max={setting.valueType === 'INTEGER' ? 10000 : undefined}
            maxLength={setting.valueType === 'TEXT' ? 120 : undefined}
            value={value}
            error={error ?? undefined}
            onChange={(event) => setValue(event.target.value)}
          />
        </div>
        <Button type="submit" size="sm" isLoading={isSaving}>
          Lưu
        </Button>
      </div>
    </form>
  );
}

export function AdminSystemSettings() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  const settingsQuery = useQuery({
    queryKey: adminOpsKeys.settings(),
    queryFn: adminOpsApi.settings,
  });

  const update = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string | number }) =>
      adminOpsApi.updateSetting(key, { value }),
    onSuccess: (setting) => {
      setNotice(`Đã cập nhật cấu hình ${setting.key}.`);
      queryClient.setQueryData<SystemSettingResponse[]>(
        adminOpsKeys.settings(),
        (previous) =>
          previous?.map((item) => (item.key === setting.key ? setting : item)) ?? [setting],
      );
    },
  });

  const actionError = update.error ? extractApiErrors(update.error).generalError : null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Quản trị</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Cấu hình hệ thống</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Các giá trị whitelist ảnh hưởng trực tiếp đến hạn đăng tin và giới hạn CV. Mọi thay đổi
          đều được ghi vào nhật ký hoạt động.
        </p>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      {settingsQuery.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full rounded-panel" />
          <Skeleton className="h-28 w-full rounded-panel" />
        </div>
      ) : settingsQuery.error ? (
        <Alert type="error" message={settingsQuery.error.message} />
      ) : !settingsQuery.data || settingsQuery.data.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-sm text-muted">Chưa có cấu hình nào.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {settingsQuery.data.map((setting) => (
            <SettingRow
              key={`${setting.key}-${setting.updatedAt ?? 'default'}`}
              setting={setting}
              isSaving={
                update.isPending && update.variables?.key === setting.key
              }
              onSave={(value) => {
                setNotice(null);
                update.mutate({ key: setting.key, value });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
