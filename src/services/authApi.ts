import { apiClient } from './apiClient';
import { messageOf, unwrap } from './apiHelpers';
import type { MessageResponse } from '@/types/api';
import type {
  ChangePasswordRequest,
  EmailRequest,
  LoginRequest,
  MeResponse,
  RefreshTokenRequest,
  RegisterRequest,
  ResetPasswordRequest,
  TokenResponse,
  VerifyEmailRequest,
} from '@/types/auth';

export const authApi = {
  login: async (payload: LoginRequest): Promise<TokenResponse> =>
    unwrap(await apiClient.post('/auth/login', payload)),

  register: async (payload: RegisterRequest): Promise<MessageResponse> => ({
    message: messageOf(await apiClient.post('/auth/register', payload)),
  }),

  verifyEmail: async (payload: VerifyEmailRequest): Promise<MessageResponse> => ({
    message: messageOf(await apiClient.post('/auth/verify-email', payload)),
  }),

  resendVerification: async (payload: EmailRequest): Promise<MessageResponse> => ({
    message: messageOf(await apiClient.post('/auth/resend-verification', payload)),
  }),

  refresh: async (payload: RefreshTokenRequest): Promise<TokenResponse> =>
    unwrap(await apiClient.post('/auth/refresh', payload)),

  logout: async (payload: RefreshTokenRequest): Promise<MessageResponse> => ({
    message: messageOf(await apiClient.post('/auth/logout', payload)),
  }),

  forgotPassword: async (payload: EmailRequest): Promise<MessageResponse> => ({
    message: messageOf(await apiClient.post('/auth/forgot-password', payload)),
  }),

  resetPassword: async (payload: ResetPasswordRequest): Promise<MessageResponse> => ({
    message: messageOf(await apiClient.post('/auth/reset-password', payload)),
  }),

  getMe: async (): Promise<MeResponse> => unwrap(await apiClient.get('/me')),

  changePassword: async (payload: ChangePasswordRequest): Promise<MessageResponse> => ({
    message: messageOf(await apiClient.post('/me/password', payload)),
  }),

  logoutAll: async (): Promise<MessageResponse> => ({
    message: messageOf(await apiClient.post('/me/logout-all')),
  }),
};
