import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { adminApi } from '@/services/adminApi';
import type { UserStatus } from '@/types/auth';
import { extractApiErrors } from '@/utils/validation';

const STATUS_OPTIONS: { value: UserStatus; label: string; description: string; tone: string }[] = [
  {
    value: 'ACTIVE',
    label: 'Hoạt động',
    description: 'Đăng nhập và dùng hệ thống bình thường. Chọn mục này để mở khóa.',
    tone: 'bg-success',
  },
  {
    value: 'LOCKED',
    label: 'Khóa',
    description: 'Chặn đăng nhập từ lần tiếp theo. Có thể mở khóa lại.',
    tone: 'bg-warning',
  },
  {
    value: 'DISABLED',
    label: 'Vô hiệu hóa',
    description: 'Ngừng tài khoản lâu dài. Dùng khi tài khoản vi phạm nghiêm trọng.',
    tone: 'bg-muted',
  },
];

export const AdminUsers = () => {
  const [userId, setUserId] = useState('');
  const [status, setStatus] = useState<UserStatus>('LOCKED');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const selected = STATUS_OPTIONS.find((option) => option.value === status) ?? STATUS_OPTIONS[0];

  const updateStatus = useMutation({
    mutationFn: ({ id, next }: { id: number; next: UserStatus }) => adminApi.updateUserStatus(id, next),
    onSuccess: (_, variables) => {
      setConfirmId(null);
      setNotice(
        `Tài khoản #${variables.id} đã chuyển sang "${
          STATUS_OPTIONS.find((option) => option.value === variables.next)?.label ?? variables.next
        }".`,
      );
    },
    onError: () => {
      setConfirmId(null);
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
    updateStatus.reset();
    setConfirmId(id);
  };

  const actionError = updateStatus.error ? extractApiErrors(updateStatus.error).generalError : null;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Người dùng"
        description="Khóa, mở khóa hoặc vô hiệu hóa tài khoản theo mã người dùng. Mã lấy từ báo cáo vi phạm hoặc nhật ký hoạt động."
      />

      <Alert
        type="info"
        message="Backend chưa có API lấy danh sách người dùng, nên trang này chỉ đổi trạng thái theo mã. Bảng danh sách sẽ có khi bổ sung GET /api/admin/users."
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="max-w-3xl space-y-5 rounded-panel border border-line bg-surface p-6 shadow-panel"
      >
        <div className="max-w-xs">
          <Input
            label="Mã người dùng"
            type="number"
            min={1}
            step={1}
            required
            inputMode="numeric"
            placeholder="VD: 12"
            value={userId}
            error={fieldError ?? undefined}
            onChange={(event) => setUserId(event.target.value)}
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">Trạng thái mới</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {STATUS_OPTIONS.map((option) => {
              const active = option.value === status;
              return (
                <label
                  key={option.value}
                  className={`cursor-pointer rounded-panel border p-3.5 transition-colors ${
                    active ? 'border-primary bg-primary-soft' : 'border-line hover:border-primary/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="user-status"
                    value={option.value}
                    checked={active}
                    onChange={() => setStatus(option.value)}
                    className="sr-only"
                  />
                  <span className="flex items-center gap-2 text-sm font-semibold text-ink-strong">
                    <span className={`size-2 rounded-full ${option.tone}`} aria-hidden="true" />
                    {option.label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted">{option.description}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <Button type="submit">Cập nhật trạng thái</Button>
      </form>

      <Modal
        open={confirmId !== null}
        onClose={() => !updateStatus.isPending && setConfirmId(null)}
        title="Xác nhận đổi trạng thái"
        description={`Tài khoản #${confirmId ?? ''} sẽ chuyển sang "${selected.label}".`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmId(null)} disabled={updateStatus.isPending}>
              Hủy
            </Button>
            <Button
              variant={status === 'ACTIVE' ? 'primary' : 'danger'}
              isLoading={updateStatus.isPending}
              onClick={() => confirmId !== null && updateStatus.mutate({ id: confirmId, next: status })}
            >
              Xác nhận
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">{selected.description}</p>
      </Modal>
    </div>
  );
};
