import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { AdminDashboardResponse } from '@/types/adminDashboard';

export const adminDashboardKeys = {
  all: ['admin-dashboard'] as const,
};

export const adminDashboardApi = {
  /** GET /api/admin/dashboard */
  get: async (): Promise<AdminDashboardResponse> => unwrap(await apiClient.get('/admin/dashboard')),
};
