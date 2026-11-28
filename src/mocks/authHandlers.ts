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
    email: 'recruiter.demo@ddamatch.test',
    password: 'RecruiterDemo2026!',
    role: 'RECRUITER',
    emailVerified: true,
  },
  {
    id: 9002,
    email: 'admin.demo@ddamatch.test',
    password: 'AdminDemo2026!',
    role: 'ADMIN',
    emailVerified: true,
  },
];

let activeDemoUser: MeResponse | null = null;

const createTokens = (role: UserRole): TokenResponse => ({
  accessToken: `mock-${role.toLowerCase()}-access-token`,
  refreshToken: `mock-${role.toLowerCase()}-refresh-token`,
  tokenType: 'Bearer',
  expiresIn: 3600,
});

export const authHandlers = [
  http.post('/api/auth/login', async ({ request }) => {
    const credentials = (await request.json()) as LoginRequest;
    const account = demoAccounts.find(
      ({ email, password }) =>
        email === credentials.email.toLowerCase() && password === credentials.password,
    );

    if (!account) {
      return HttpResponse.json(
        {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid demo email or password.',
          fields: null,
        },
        { status: 401 },
      );
    }

    const user: MeResponse = {
      id: account.id,
      email: account.email,
      role: account.role,
      emailVerified: account.emailVerified,
    };
    activeDemoUser = user;
    return HttpResponse.json(createTokens(user.role));
  }),
  http.get('/api/me', ({ request }) => {
    const accessToken = activeDemoUser
      ? createTokens(activeDemoUser.role).accessToken
      : null;
    if (
      !activeDemoUser ||
      request.headers.get('Authorization') !== `Bearer ${accessToken}`
    ) {
      return HttpResponse.json(
        {
          code: 'UNAUTHORIZED',
          message: 'Sign in with a local demo account.',
          fields: null,
        },
        { status: 401 },
      );
    }
    return HttpResponse.json(activeDemoUser);
  }),
  http.post('/api/auth/refresh', async ({ request }) => {
    const payload = (await request.json()) as { refreshToken: string };
    if (!activeDemoUser || payload.refreshToken !== createTokens(activeDemoUser.role).refreshToken) {
      return HttpResponse.json(
        {
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Local demo session expired.',
          fields: null,
        },
        { status: 401 },
      );
    }
    return HttpResponse.json(createTokens(activeDemoUser.role));
  }),
  http.post('/api/auth/logout', () => {
    activeDemoUser = null;
    return HttpResponse.json({ message: 'Signed out of the local demo.' });
  }),
];
