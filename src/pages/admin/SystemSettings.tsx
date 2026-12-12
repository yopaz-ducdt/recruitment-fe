import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { EmptyState } from '@/components/admin/EmptyState';
import { adminOpsApi, adminOpsKeys } from '@/services/adminOpsApi';
import type { SystemSettingResponse } from '@/types/adminOps';
import { formatAdminDateTime } from '@/utils/adminLabels';
import { extractApiErrors } from '@/utils/validation';

interface SettingMeta {
  label: string;
  hint: string;
  unit?: string;
}

const SETTING_META: Record<string, SettingMeta> = {
  site_name: { label: 'Tên hệ thống', hint: 'Hiển thị trên tiêu đề trang và trong email gửi người dùng.' },
  default_job_publish_days: {
    label: 'Số ngày đăng tin mặc định',
    hint: 'Hạn đăng gợi ý khi nhà tuyển dụng không tự chọn.',
    unit: 'ngày',
  },
  max_job_publish_days: { label: 'Số ngày đăng tin tối đa', hint: 'Hạn đăng xa nhất được phép chọn.', unit: 'ngày' },
  max_resume_file_size_mb: {
    label: 'Dung lượng CV tối đa',
    hint: 'Giới hạn kích thước file PDF hoặc DOCX khi tải lên.',
    unit: 'MB',
  },
  max_active_resumes: { label: 'Số CV tối đa mỗi ứng viên', hint: 'Số CV chưa xóa được giữ cùng lúc.', unit: 'CV' },
};

const SECTIONS: { title: string; description: string; keys: string[] }[] = [
  { title: 'Chung', description: 'Thông tin nhận diện của hệ thống.', keys: ['site_name'] },
  {
    title: 'Tin tuyển dụng',
    description: 'Áp dụng khi nhà tuyển dụng đăng hoặc đăng lại tin.',
    keys: ['default_job_publish_days', 'max_job_publish_days'],
  },
  {
    title: 'CV ứng viên',
    description: 'Giới hạn khi ứng viên tải CV lên.',
    keys: ['max_resume_file_size_mb', 'max_active_resumes'],
  },
];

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
  const isNumber = setting.valueType === 'INTEGER';
  const dirty = value.trim() !== String(setting.value);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isNumber) {
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
        setError('Nhập số nguyên từ 1 đến 10000.');
        return;
      }
      setError(null);
      onSave(parsed);
      return;
    }
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 120) {
      setError('Nhập từ 1 đến 120 ký tự.');
      return;
    }
    setError(null);
    onSave(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] md:items-start md:gap-6"
    >
      <div className="min-w-0">
        <label htmlFor={`setting-${setting.key}`} className="text-sm font-semibold text-ink-strong">
          {meta?.label ?? setting.key}
        </label>
        <p className="mt-0.5 text-[13px] leading-5 text-muted">{meta?.hint}</p>
        <p className="mt-1 text-[11px] text-muted-light">
          <span className="font-mono">{setting.key}</span> ·{' '}
          {setting.updatedAt
            ? `cập nhật ${formatAdminDateTime(setting.updatedAt)}${setting.updatedBy ? ` bởi #${setting.updatedBy}` : ''}`
            : 'đang dùng giá trị mặc định'}
        </p>
      </div>
      <div>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              id={`setting-${setting.key}`}
              type={isNumber ? 'number' : 'text'}
              min={isNumber ? 1 : undefined}
              max={isNumber ? 10000 : undefined}
              maxLength={isNumber ? undefined : 120}
              value={value}
              aria-invalid={error ? true : undefined}
              onChange={(event) => setValue(event.target.value)}
              className={`h-9 w-full rounded-control border bg-surface px-3 text-sm text-ink outline-none focus:ring-4 ${
                meta?.unit ? 'pr-14' : ''
              } ${isNumber ? 'tabular-nums' : ''} ${
                error ? 'border-danger focus:ring-danger/10' : 'border-line focus:border-primary focus:ring-primary/10'
              }`}
            />
            {meta?.unit && (
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">
                {meta.unit}
              </span>
            )}
          </div>
          <Button type="submit" size="sm" isLoading={isSaving} disabled={!dirty}>
            Lưu
          </Button>
        </div>
        {error && <p className="mt-1 text-xs text-danger">{error}</p>}
      </div>
    </form>
  );
}

export function AdminSystemSettings() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  const settingsQuery = useQuery({ queryKey: adminOpsKeys.settings(), queryFn: adminOpsApi.settings });

  const update = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string | number }) => adminOpsApi.updateSetting(key, { value }),
    onSuccess: (setting) => {
      setNotice(`Đã lưu "${SETTING_META[setting.key]?.label ?? setting.key}".`);
      queryClient.setQueryData<SystemSettingResponse[]>(
        adminOpsKeys.settings(),
        (previous) => previous?.map((item) => (item.key === setting.key ? setting : item)) ?? [setting],
      );
    },
  });

  const actionError = update.error ? extractApiErrors(update.error).generalError : null;
  const settings = settingsQuery.data ?? [];
  const known = new Set(SECTIONS.flatMap((section) => section.keys));
  const sections = [
    ...SECTIONS.map((section) => ({
      ...section,
      items: section.keys
        .map((key) => settings.find((setting) => setting.key === key))
        .filter((setting): setting is SystemSettingResponse => setting !== undefined),
    })),
    {
      title: 'Khác',
      description: 'Cài đặt chưa được phân nhóm.',
      keys: [],
      items: settings.filter((setting) => !known.has(setting.key)),
    },
  ].filter((section) => section.items.length > 0);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Cài đặt hệ thống"
        description="Các giá trị này ảnh hưởng trực tiếp đến hạn đăng tin và giới hạn CV. Mọi thay đổi được ghi vào nhật ký hoạt động."
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      {settingsQuery.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-40 w-full rounded-panel" />
          <Skeleton className="h-40 w-full rounded-panel" />
        </div>
      ) : settingsQuery.error ? (
        <Alert type="error" message={settingsQuery.error.message} />
      ) : sections.length === 0 ? (
        <div className="rounded-panel border border-line bg-surface">
          <EmptyState title="Chưa có cài đặt nào" />
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.title} className="overflow-hidden rounded-panel border border-line bg-surface shadow-panel">
            <header className="border-b border-line bg-surface-muted/50 px-5 py-3">
              <h2 className="text-[15px] font-semibold text-ink-strong">{section.title}</h2>
              <p className="text-xs text-muted">{section.description}</p>
            </header>
            <div className="divide-y divide-line">
              {section.items.map((setting) => (
                <SettingRow
                  key={`${setting.key}-${setting.updatedAt ?? 'default'}`}
                  setting={setting}
                  isSaving={update.isPending && update.variables?.key === setting.key}
                  onSave={(value) => {
                    setNotice(null);
                    update.mutate({ key: setting.key, value });
                  }}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
