import { apiClient } from './apiClient';
import type { UserStatus } from '@/types/auth';

export const adminApi = {
  /** PATCH /api/admin/users/{userId}/status */
  updateUserStatus: async (userId: number, status: UserStatus): Promise<void> => {
    await apiClient.patch(`/admin/users/${userId}/status`, { status });
  },
};
