import { http, HttpResponse } from 'msw';
import type {
  LoginRequest,
  MeResponse,
  TokenResponse,
  UserRole,
} from '@/types/auth';

interface DemoAccount extends MeResponse {
  password: string;
}

const demoAccounts: DemoAccount[] = [
  {
    id: 9001,
    email: 'candidate.demo@ddamatch.test',
    password: 'CandidateDemo2026!',
    role: 'CANDIDATE',
    emailVerified: true,
  },
  {
    id: 9002,
    email: 'recruiter.demo@ddamatch.test',
    password: 'RecruiterDemo2026!',
    role: 'RECRUITER',
    emailVerified: true,
  },
  {
    id: 9003,
    email: 'admin.demo@ddamatch.test',
    password: 'AdminDemo2026!',
    role: 'ADMIN',
    emailVerified: true,
  },
];

const pendingVerification = new Map<string, { code: string; role: UserRole }>();

let activeDemoUser: MeResponse | null = null;

const createTokens = (role: UserRole): TokenResponse => ({
  accessToken: `mock-${role.toLowerCase()}-access-token`,
  refreshToken: `mock-${role.toLowerCase()}-refresh-token`,
  tokenType: 'Bearer',
  expiresIn: 900,
});

const ok = <T>(data: T, message: string, status = 200) =>
  HttpResponse.json(
    { success: true, message, data, timestamp: new Date().toISOString() },
    { status },
  );

const fail = (code: string, message: string, status: number, fields?: Record<string, string>) =>
  HttpResponse.json({ code, message, fields: fields ?? null }, { status });

export const authHandlers = [
  http.post('/api/auth/register', async ({ request }) => {
    const payload = (await request.json()) as {
      email: string;
      password: string;
      role: UserRole;
    };
    const email = payload.email.toLowerCase();
    if (demoAccounts.some((account) => account.email === email) || pendingVerification.has(email)) {
      return fail('EMAIL_ALREADY_EXISTS', 'Email đã được sử dụng', 409, { email: 'Email đã được sử dụng' });
    }
    pendingVerification.set(email, { code: '123456', role: payload.role });
    return ok(
      null,
      'Đăng ký thành công. Vui lòng kiểm tra email để lấy mã xác thực tài khoản.',
      201,
    );
  }),
  http.post('/api/auth/verify-email', async ({ request }) => {
    const payload = (await request.json()) as { email: string; code: string };
    const email = payload.email?.toLowerCase() ?? '';
    const pending = pendingVerification.get(email);
    if (!pending || pending.code !== payload.code) {
      return fail('INVALID_VERIFICATION_CODE', 'Mã xác thực không đúng hoặc đã hết hạn', 400);
    }
    demoAccounts.push({
      id: 9100 + demoAccounts.length,
      email,
      password: 'DemoPassword2026!',
      role: pending.role,
      emailVerified: true,
    });
    pendingVerification.delete(email);
    return ok(null, 'Xác thực email thành công.');
  }),
  http.post('/api/auth/resend-verification', async ({ request }) => {
    const payload = (await request.json()) as { email: string };
    const email = payload.email?.toLowerCase() ?? '';
    if (pendingVerification.has(email)) {
      pendingVerification.set(email, { code: '123456', role: pendingVerification.get(email)!.role });
    }
    return ok(
      null,
      'Nếu email tồn tại và chưa xác thực, chúng tôi đã gửi lại mã xác thực.',
      202,
    );
  }),
  http.post('/api/auth/login', async ({ request }) => {
    const credentials = (await request.json()) as LoginRequest;
    const account = demoAccounts.find(
      ({ email, password }) =>
        email === credentials.email.toLowerCase() && password === credentials.password,
    );

    if (!account) {
      return fail('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng', 401);
    }

    activeDemoUser = {
      id: account.id,
      email: account.email,
      role: account.role,
      emailVerified: account.emailVerified,
    };
    return ok(createTokens(account.role), 'Đăng nhập thành công.');
  }),
  http.get('/api/me', ({ request }) => {
    const accessToken = activeDemoUser
      ? createTokens(activeDemoUser.role).accessToken
      : null;
    if (
      !activeDemoUser ||
      request.headers.get('Authorization') !== `Bearer ${accessToken}`
    ) {
      return fail('UNAUTHORIZED', 'Chưa đăng nhập hoặc token không hợp lệ', 401);
    }
    return ok(activeDemoUser, 'Lấy thông tin tài khoản thành công.');
  }),
  http.post('/api/auth/refresh', async ({ request }) => {
    const payload = (await request.json()) as { refreshToken: string };
    if (!activeDemoUser || payload.refreshToken !== createTokens(activeDemoUser.role).refreshToken) {
      return fail('INVALID_REFRESH_TOKEN', 'Phiên đăng nhập đã hết hạn', 401);
    }
    return ok(createTokens(activeDemoUser.role), 'Làm mới token thành công.');
  }),
  http.post('/api/auth/logout', () => {
    activeDemoUser = null;
    return ok(null, 'Đăng xuất thành công.');
  }),
  http.post('/api/auth/forgot-password', () =>
    ok(null, 'Nếu email tồn tại, chúng tôi đã gửi link đặt lại mật khẩu.', 202),
  ),
  http.post('/api/auth/reset-password', () => ok(null, 'Đặt lại mật khẩu thành công.')),
];
