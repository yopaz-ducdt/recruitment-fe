import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { authApi } from '@/services/authApi';
import { extractApiErrors, validateEmail } from '@/utils/validation';

const CODE_PATTERN = /^\d{6}$/;

export const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [code, setCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errors: Record<string, string> = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;
    if (!CODE_PATTERN.test(code.trim())) {
      errors.code = 'Mã xác thực phải gồm 6 chữ số.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const response = await authApi.verifyEmail({
        email: email.trim().toLowerCase(),
        code: code.trim(),
      });
      setSuccessMessage(response.message);
    } catch (err) {
      const extracted = extractApiErrors(err);
      setError(extracted.generalError);
      setFieldErrors(extracted.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResendMessage(null);
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldErrors((prev) => ({ ...prev, email: emailErr }));
      return;
    }
    setIsResending(true);
    try {
      const response = await authApi.resendVerification({
        email: email.trim().toLowerCase(),
      });
      setResendMessage(response.message);
    } catch (err) {
      setError(extractApiErrors(err).generalError);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Card className="w-full">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-ink tracking-tight">Xác thực Email</h1>
        <p className="mt-1.5 text-xs text-muted">
          Nhập mã 6 chữ số đã được gửi tới email đăng ký của bạn
        </p>
      </div>

      {successMessage ? (
        <div className="space-y-4">
          <Alert type="success" title="Thành công" message={successMessage} />
          <p className="text-xs text-muted text-center">
            Tài khoản của bạn đã được kích hoạt. Hãy đăng nhập để bắt đầu!
          </p>
          <Link className="block" to="/login">
            <Button variant="primary" className="w-full">Đăng nhập ngay</Button>
          </Link>
        </div>
      ) : (
        <>
          {error && <Alert type="error" message={error} className="mb-5" />}
          {resendMessage && <Alert type="info" message={resendMessage} className="mb-5" />}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Địa chỉ Email"
              type="email"
              name="email"
              required
              maxLength={320}
              autoComplete="email"
              placeholder="candidate@example.com"
              value={email}
              error={fieldErrors.email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Mã xác thực"
              name="code"
              required
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder="123456"
              value={code}
              error={fieldErrors.code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            <Button type="submit" className="w-full mt-2" size="md" isLoading={isSubmitting}>
              Xác thực tài khoản
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="font-semibold text-primary hover:underline disabled:opacity-50"
            >
              {isResending ? 'Đang gửi...' : 'Gửi lại mã'}
            </button>
            <Link to="/login" className="font-semibold text-muted hover:underline">
              ← Quay lại Đăng nhập
            </Link>
          </div>
        </>
      )}
    </Card>
  );
};
