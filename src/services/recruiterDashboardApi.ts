import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { RecruiterDashboardResponse } from '@/types/recruiterDashboard';

export const recruiterDashboardKeys = {
  all: ['recruiter-dashboard'] as const,
};

export const recruiterDashboardApi = {
  /** GET /api/recruiter/dashboard */
  get: async (): Promise<RecruiterDashboardResponse> => unwrap(await apiClient.get('/recruiter/dashboard')),
};
