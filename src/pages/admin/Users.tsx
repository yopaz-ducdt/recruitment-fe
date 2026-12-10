import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { adminApi } from '@/services/adminApi';
import { extractApiErrors } from '@/utils/validation';
import type { UserStatus } from '@/types/auth';

const STATUS_OPTIONS: { value: UserStatus; label: string; description: string }[] = [
  {
    value: 'ACTIVE',
    label: 'Hoạt động',
    description: 'Tài khoản có thể đăng nhập và sử dụng hệ thống bình thường.',
  },
  {
    value: 'LOCKED',
    label: 'Tạm khoá',
    description: 'Tài khoản bị khoá tạm thời, không thể đăng nhập.',
  },
  {
    value: 'DISABLED',
    label: 'Vô hiệu hoá',
    description: 'Tài khoản bị vô hiệu hoá lâu dài.',
  },
];

export const AdminUsers = () => {
  const [userId, setUserId] = useState('');
  const [status, setStatus] = useState<UserStatus>('ACTIVE');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const updateStatus = useMutation({
    mutationFn: ({ id, next }: { id: number; next: UserStatus }) =>
      adminApi.updateUserStatus(id, next),
    onSuccess: (_, variables) => {
      setNotice(
        `Đã cập nhật tài khoản #${variables.id} sang trạng thái ${
          STATUS_OPTIONS.find((option) => option.value === variables.next)?.label ?? variables.next
        }.`,
      );
    },
    onError: () => {
      setNotice(null);
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
      setFieldError('Mã người dùng phải là số nguyên dương.');
      return;
    }
    setFieldError(null);
    setNotice(null);
    updateStatus.mutate({ id, next: status });
  };

  const selectedStatus = STATUS_OPTIONS.find((option) => option.value === status);
  const actionError = updateStatus.error ? extractApiErrors(updateStatus.error).generalError : null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Quản trị</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Quản lý người dùng</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Khoá, mở khoá hoặc vô hiệu hoá tài khoản người dùng theo mã tài khoản.
        </p>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <h2 className="text-base font-bold text-ink-strong">Cập nhật trạng thái tài khoản</h2>
          <p className="mt-1 text-[13px] text-muted">
            Nhập mã người dùng cần xử lý và chọn trạng thái mới. Thao tác này được ghi vào nhật ký
            hệ thống.
          </p>

          <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
            <Input
              label="Mã người dùng"
              type="number"
              min={1}
              step={1}
              required
              inputMode="numeric"
              placeholder="Ví dụ: 12"
              value={userId}
              error={fieldError ?? undefined}
              onChange={(event) => setUserId(event.target.value)}
            />
            <Select
              label="Trạng thái mới"
              value={status}
              onChange={(event) => setStatus(event.target.value as UserStatus)}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            {selectedStatus && (
              <p className="rounded-panel bg-surface-muted p-3 text-[12px] leading-5 text-muted">
                {selectedStatus.description}
              </p>
            )}
            <Button type="submit" isLoading={updateStatus.isPending}>
              Cập nhật trạng thái
            </Button>
          </form>
        </Card>

        <Card className="space-y-3 bg-surface-muted/40">
          <h2 className="text-sm font-bold text-ink-strong">Lưu ý</h2>
          <ul className="space-y-2 text-[13px] leading-6 text-muted">
            <li>• Khoá tài khoản sẽ chặn đăng nhập ngay từ lần tiếp theo.</li>
            <li>• Mở khoá bằng cách chuyển trạng thái về “Hoạt động”.</li>
            <li>• Kiểm tra kỹ mã người dùng trước khi vô hiệu hoá.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
};
