import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { authApi } from '@/services/authApi';
import { extractApiErrors, validateConfirmPassword, validatePassword } from '@/utils/validation';
import { notificationCenterPath } from '@/utils/notificationFormat';
import type { UserRole } from '@/types/auth';

const ROLE_LABEL: Record<UserRole, string> = {
  CANDIDATE: 'Ứng viên',
  RECRUITER: 'Nhà tuyển dụng',
  ADMIN: 'Quản trị viên',
};

const NOTIFICATION_PATH: Record<UserRole, string> = {
  CANDIDATE: '/candidate/notifications',
  RECRUITER: '/recruiter/notifications',
  ADMIN: '/admin/notifications',
};

export function Account() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  const changePassword = useMutation({
    mutationFn: () => authApi.changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFieldErrors({});
      setFormError(null);
      setNotice('Đã đổi mật khẩu. Các phiên đăng nhập khác đã được đăng xuất.');
    },
    onError: (error) => {
      const extracted = extractApiErrors(error);
      setNotice(null);
      setFormError(extracted.generalError);
      setFieldErrors(extracted.fieldErrors);
    },
  });

  const logoutAll = useMutation({
    mutationFn: authApi.logoutAll,
    onSuccess: async () => {
      await logout();
      navigate('/login', { replace: true });
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    if (!currentPassword) {
      errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.';
    }
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      errors.newPassword = passwordError;
    }
    const confirmError = validateConfirmPassword(newPassword, confirmPassword);
    if (confirmError) {
      errors.confirmPassword = confirmError;
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(null);
      return;
    }
    setFieldErrors({});
    setNotice(null);
    changePassword.mutate();
  };

  if (!user) return null;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Cài đặt tài khoản
        </p>
        <h1 className="mt-2 text-[26px] font-bold leading-8 text-ink-strong sm:text-3xl">
          Tài khoản & bảo mật
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
          Quản lý mật khẩu, phiên đăng nhập và cài đặt thông báo của bạn.
        </p>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {formError && <Alert type="error" message={formError} />}
      {logoutAll.error && <Alert type="error" message={logoutAll.error.message} />}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <h2 className="text-base font-bold text-ink-strong">Đổi mật khẩu</h2>
          <p className="mt-1 text-[13px] text-muted">
            Mật khẩu từ 8 đến 72 ký tự, gồm ít nhất một chữ và một số. Đổi mật khẩu sẽ đăng xuất
            các phiên khác của bạn.
          </p>

          <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
            <Input
              label="Mật khẩu hiện tại"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              error={fieldErrors.currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Mật khẩu mới"
                type="password"
                autoComplete="new-password"
                required
                value={newPassword}
                error={fieldErrors.newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
              <Input
                label="Nhập lại mật khẩu mới"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                error={fieldErrors.confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>
            <Button type="submit" isLoading={changePassword.isPending}>
              Cập nhật mật khẩu
            </Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="text-base font-bold text-ink-strong">Thông tin tài khoản</h2>
            <dl className="mt-3 space-y-2.5 text-[13px]">
              <div>
                <dt className="text-[11px] text-muted">Email</dt>
                <dd className="mt-0.5 break-all font-medium text-ink">{user.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted">Vai trò</dt>
                <dd className="mt-1">
                  <Badge variant="primary">{ROLE_LABEL[user.role]}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted">Trạng thái email</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {user.emailVerified ? 'Đã xác thực' : 'Chưa xác thực'}
                </dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-semibold">
              <Link
                to={NOTIFICATION_PATH[user.role]}
                className="text-primary hover:text-primary-strong"
              >
                Cài đặt thông báo →
              </Link>
              <Link
                to={notificationCenterPath[user.role]}
                className="text-primary hover:text-primary-strong"
              >
                Trung tâm thông báo →
              </Link>
            </div>
          </Card>

          {user.role === 'CANDIDATE' && (
            <Card>
              <h2 className="text-base font-bold text-ink-strong">Tương tác của bạn</h2>
              <div className="mt-3 grid gap-2 text-sm font-semibold">
                <Link
                  to="/candidate/saved-jobs"
                  className="rounded-panel border border-line px-3 py-2 text-primary hover:bg-primary-soft"
                >
                  Việc làm đã lưu →
                </Link>
                <Link
                  to="/candidate/followed-companies"
                  className="rounded-panel border border-line px-3 py-2 text-primary hover:bg-primary-soft"
                >
                  Công ty đang theo dõi →
                </Link>
                <Link
                  to="/candidate/job-alerts"
                  className="rounded-panel border border-line px-3 py-2 text-primary hover:bg-primary-soft"
                >
                  Job alert của tôi →
                </Link>
              </div>
            </Card>
          )}

          {user.role === 'ADMIN' && (
            <Card>
              <h2 className="text-base font-bold text-ink-strong">Vận hành hệ thống</h2>
              <div className="mt-3 grid gap-2 text-sm font-semibold">
                <Link
                  to="/admin/reports"
                  className="rounded-panel border border-line px-3 py-2 text-primary hover:bg-primary-soft"
                >
                  Báo cáo vi phạm →
                </Link>
                <Link
                  to="/admin/audit-logs"
                  className="rounded-panel border border-line px-3 py-2 text-primary hover:bg-primary-soft"
                >
                  Nhật ký hoạt động →
                </Link>
                <Link
                  to="/admin/settings"
                  className="rounded-panel border border-line px-3 py-2 text-primary hover:bg-primary-soft"
                >
                  Cấu hình hệ thống →
                </Link>
                <Link
                  to="/admin/model-versions"
                  className="rounded-panel border border-line px-3 py-2 text-primary hover:bg-primary-soft"
                >
                  Model Registry →
                </Link>
                <Link
                  to="/admin/ai-jobs"
                  className="rounded-panel border border-line px-3 py-2 text-primary hover:bg-primary-soft"
                >
                  Tác vụ AI →
                </Link>
              </div>
            </Card>
          )}

          <Card>
            <h2 className="text-base font-bold text-ink-strong">Phiên đăng nhập</h2>
            <p className="mt-1 text-[13px] leading-6 text-muted">
              Đăng xuất khỏi tất cả thiết bị đang sử dụng tài khoản này. Bạn sẽ cần đăng nhập lại
              trên mọi thiết bị.
            </p>

            {!confirmLogoutAll ? (
              <Button
                variant="outline"
                size="sm"
                className="mt-3 rounded-full"
                onClick={() => setConfirmLogoutAll(true)}
              >
                Đăng xuất khỏi tất cả thiết bị
              </Button>
            ) : (
              <div className="mt-3 rounded-panel border border-warning/30 bg-warning-soft p-3">
                <p className="text-[13px] font-medium text-warning">
                  Xác nhận đăng xuất khỏi tất cả thiết bị?
                </p>
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    isLoading={logoutAll.isPending}
                    onClick={() => logoutAll.mutate()}
                  >
                    Đăng xuất tất cả
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmLogoutAll(false)}>
                    Hủy
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
