import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { authApi } from '@/services/authApi';
import {
  extractApiErrors,
  PASSWORD_POLICY_MESSAGE,
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from '@/utils/validation';

export const RegisterRecruiter: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    // Client-side validation matching Backend constraints
    const errors: Record<string, string> = {};

    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;

    const passwordErr = validatePassword(password);
    if (passwordErr) errors.password = passwordErr;

    const confirmErr = validateConfirmPassword(password, confirmPassword);
    if (confirmErr) errors.confirmPassword = confirmErr;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await authApi.register({
        email: email.trim().toLowerCase(),
        password,
        role: 'RECRUITER',
      });
      setSuccessMessage(response.message);
    } catch (err) {
      const extracted = extractApiErrors(err);
      setGeneralError(extracted.generalError);
      setFieldErrors(extracted.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailChange = (val: string) => {
    setEmail(val);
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

  const handleConfirmPasswordChange = (val: string) => {
    setConfirmPassword(val);
    if (fieldErrors.confirmPassword) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.confirmPassword;
        return next;
      });
    }
  };

  return (
    <Card className="w-full">
      <div className="mb-6 text-center">
        <span className="inline-block text-[11px] font-semibold text-ai bg-ai/10 px-2.5 py-0.5 rounded-full mb-2">
          Dành cho Doanh nghiệp & Nhà tuyển dụng
        </span>
        <h1 className="text-2xl font-bold text-ink tracking-tight">
          Đăng ký tài khoản tuyển dụng
        </h1>
        <p className="mt-1.5 text-xs text-muted">
          Đăng tin tuyển dụng và tìm kiếm nhân tài chất lượng cao với trợ lý AI
        </p>
      </div>

      {successMessage ? (
        <div className="space-y-4">
          <Alert type="success" title="Đăng ký thành công" message={successMessage} />
          <p className="text-xs text-muted text-center">
            Nhập mã 6 chữ số trong email để kích hoạt tài khoản, sau đó thiết lập hồ sơ công ty.
          </p>
          <div className="space-y-2 pt-2">
            <Link className="block" to={`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`}>
              <Button variant="secondary" className="w-full">
                Nhập mã xác thực
              </Button>
            </Link>
            <Link className="block" to="/login">
              <Button variant="outline" className="w-full">
                Đi tới Đăng nhập
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {generalError && <Alert type="error" message={generalError} className="mb-5" />}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Email công việc"
              type="email"
              name="email"
              required
              maxLength={320}
              autoComplete="email"
              placeholder="hr@company.com"
              value={email}
              error={fieldErrors.email}
              onChange={(e) => handleEmailChange(e.target.value)}
            />

            <Input
              label="Mật khẩu"
              type="password"
              name="password"
              required
              maxLength={72}
              autoComplete="new-password"
              placeholder="••••••••"
              hint={PASSWORD_POLICY_MESSAGE}
              value={password}
              error={fieldErrors.password}
              onChange={(e) => handlePasswordChange(e.target.value)}
            />

            <Input
              label="Xác nhận mật khẩu"
              type="password"
              name="confirmPassword"
              required
              maxLength={72}
              autoComplete="new-password"
              placeholder="••••••••"
              value={confirmPassword}
              error={fieldErrors.confirmPassword}
              onChange={(e) => handleConfirmPasswordChange(e.target.value)}
            />

            <Button
              type="submit"
              variant="secondary"
              className="w-full mt-2"
              size="md"
              isLoading={isSubmitting}
            >
              Đăng ký Nhà tuyển dụng
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-line/40 text-center space-y-2">
            <p className="text-xs text-muted">
              Đã có tài khoản?{' '}
              <Link
                to="/login"
                className="text-primary font-semibold hover:underline"
              >
                Đăng nhập ngay
              </Link>
            </p>
            <p className="text-xs text-muted">
              Bạn là Ứng viên tìm việc?{' '}
              <Link
                to="/register"
                className="text-primary font-semibold hover:underline"
              >
                Đăng ký tìm việc
              </Link>
            </p>
          </div>
        </>
      )}
    </Card>
  );
};
