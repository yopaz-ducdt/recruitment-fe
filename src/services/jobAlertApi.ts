import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type {
  CreateJobAlertRequest,
  JobAlertResponse,
  UpdateJobAlertRequest,
} from '@/types/jobAlert';

export const jobAlertKeys = {
  all: ['job-alerts'] as const,
  list: () => [...jobAlertKeys.all, 'list'] as const,
};

export const jobAlertApi = {
  /** GET /api/candidate/job-alerts */
  list: async (): Promise<JobAlertResponse[]> =>
    unwrap(await apiClient.get('/candidate/job-alerts')),

  /** POST /api/candidate/job-alerts */
  create: async (payload: CreateJobAlertRequest): Promise<JobAlertResponse> =>
    unwrap(await apiClient.post('/candidate/job-alerts', payload)),

  /** PATCH /api/candidate/job-alerts/{id} */
  update: async (id: number, payload: UpdateJobAlertRequest): Promise<JobAlertResponse> =>
    unwrap(await apiClient.patch(`/candidate/job-alerts/${id}`, payload)),

  /** DELETE /api/candidate/job-alerts/{id} */
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/candidate/job-alerts/${id}`);
  },
};
