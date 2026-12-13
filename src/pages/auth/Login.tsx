import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { authApi } from '@/services/authApi';
import { extractApiErrors, validateEmail } from '@/utils/validation';
import type { UserRole } from '@/types/auth';

const ROLE_HOME: Record<UserRole, string> = {
  ADMIN: '/admin/dashboard',
  RECRUITER: '/recruiter/dashboard',
  CANDIDATE: '/jobs',
};

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [emailNotVerified, setEmailNotVerified] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setEmailNotVerified(false);
    setResendMessage(null);
    setResendError(null);

    const errors: Record<string, string> = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;

    if (!password) {
      errors.password = 'Vui lòng nhập mật khẩu.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const profile = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      const from = (location.state as { from?: { pathname: string } })?.from?.pathname;
      const roleHome = ROLE_HOME[profile.role];
      // Guest links on public pages send their own path as "from" (e.g. /jobs), so only honor it inside the role's area.
      const isAllowedFrom = (path: string) => {
        if (profile.role === 'RECRUITER') return path.startsWith('/recruiter');
        if (profile.role === 'ADMIN') return path.startsWith('/admin');
        return !path.startsWith('/recruiter') && !path.startsWith('/admin');
      };
      navigate(from && isAllowedFrom(from) ? from : roleHome, { replace: true });
    } catch (err) {
      const extracted = extractApiErrors(err);
      setGeneralError(extracted.generalError);
      setFieldErrors(extracted.fieldErrors);
      setEmailNotVerified(extracted.code === 'EMAIL_NOT_VERIFIED');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldErrors((prev) => ({ ...prev, email: emailErr }));
      return;
    }

    setResendMessage(null);
    setResendError(null);
    setIsResending(true);
    try {
      const response = await authApi.resendVerification({
        email: email.trim().toLowerCase(),
      });
      setResendMessage(response.message);
    } catch (err) {
      setResendError(extractApiErrors(err).generalError);
    } finally {
      setIsResending(false);
    }
  };

  const handleEmailChange = (val: string) => {
    setEmail(val);
    setEmailNotVerified(false);
    setResendMessage(null);
    setResendError(null);
    if (fieldErrors.email) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.email;
        return next;
      });
    }
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (fieldErrors.password) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.password;
        return next;
      });
    }
  };

  // A signed-in user who opens or reloads /login goes back to their area.
  // While this form signs in, handleSubmit does the navigation itself (it may honor the "from" path).
  if (user && !isSubmitting) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }

  return (
    <Card className="w-full">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-ink tracking-tight">
          Đăng nhập hệ thống
        </h1>
        <p className="mt-1.5 text-xs text-muted">
          Truy cập tài khoản EasyJob của bạn
        </p>
      </div>

      {generalError && !emailNotVerified && (
        <Alert type="error" message={generalError} className="mb-5" />
      )}

      {emailNotVerified && (
        <div className="mb-5 rounded-control border border-warning/30 bg-warning-soft p-3.5 text-sm">
          <p className="font-semibold text-warning">Tài khoản chưa được xác thực email.</p>
          <p className="mt-1 text-[12px] leading-5 text-ink">
            Nhập mã 6 chữ số đã gửi tới {email.trim()} hoặc yêu cầu gửi lại mã.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link to={`/verify-email?email=${encodeURIComponent(email.trim())}`}>
              <Button size="sm">Nhập mã xác thực</Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              isLoading={isResending}
              onClick={handleResendVerification}
            >
              Gửi lại mã
            </Button>
          </div>
          {resendMessage && (
            <p className="mt-2 text-[12px] font-medium text-success">{resendMessage}</p>
          )}
          {resendError && (
            <p className="mt-2 text-[12px] font-medium text-danger">{resendError}</p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Địa chỉ Email"
          type="email"
          name="email"
          required
          maxLength={320}
          autoComplete="email"
          placeholder="name@company.com"
          value={email}
          error={fieldErrors.email}
          onChange={(e) => handleEmailChange(e.target.value)}
        />

        <div>
          <Input
            label="Mật khẩu"
            type="password"
            name="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            error={fieldErrors.password}
            onChange={(e) => handlePasswordChange(e.target.value)}
          />
          <div className="mt-1.5 text-right">
            <Link
              to="/forgot-password"
              className="text-xs text-primary hover:underline font-medium"
            >
              Quên mật khẩu?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full mt-2"
          size="md"
          isLoading={isSubmitting}
        >
          Đăng nhập
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-line/40 text-center space-y-2">
        <p className="text-xs text-muted">
          Chưa có tài khoản Ứng viên?{' '}
          <Link
            to="/register"
            className="text-primary font-semibold hover:underline"
          >
            Đăng ký tìm việc
          </Link>
        </p>
        <p className="text-xs text-muted">
          Bạn là Nhà tuyển dụng?{' '}
          <Link
            to="/register-recruiter"
            className="text-ai font-semibold hover:underline"
          >
            Đăng ký tuyển dụng
          </Link>
        </p>
      </div>
    </Card>
  );
};
