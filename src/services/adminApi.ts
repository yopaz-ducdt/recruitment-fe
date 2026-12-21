import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type { UserRole, UserStatus } from '@/types/auth';

export interface AdminUserResponse {
  id: number;
  email: string;
  role: UserRole;
  status: UserStatus;
  emailVerified: boolean;
  createdAt: string;
}

export interface AdminUserQuery {
  role?: UserRole;
  status?: UserStatus;
  q?: string;
  page: number;
  size: number;
}

export const adminUserKeys = {
  all: ['admin-users'] as const,
  list: (query: AdminUserQuery) => [...adminUserKeys.all, query] as const,
};

export const adminApi = {
  /** GET /api/admin/users */
  listUsers: async (query: AdminUserQuery): Promise<PageResponse<AdminUserResponse>> =>
    unwrap(await apiClient.get('/admin/users', { params: query })),

  /** PATCH /api/admin/users/{userId}/status */
  updateUserStatus: async (userId: number, status: UserStatus): Promise<void> => {
    await apiClient.patch(`/admin/users/${userId}/status`, { status });
  },
};
