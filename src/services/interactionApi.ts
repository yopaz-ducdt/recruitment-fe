import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type { CompanyFollowResponse, SavedJobResponse } from '@/types/interaction';

export const savedJobKeys = {
  all: ['saved-jobs'] as const,
  lists: () => [...savedJobKeys.all, 'list'] as const,
  list: (page: number, size: number) => [...savedJobKeys.lists(), page, size] as const,
};

export const savedJobApi = {
  /** GET /api/candidate/saved-jobs */
  list: async (page = 0, size = 20): Promise<PageResponse<SavedJobResponse>> =>
    unwrap(await apiClient.get('/candidate/saved-jobs', { params: { page, size } })),

  /** POST /api/candidate/saved-jobs/{jobId} */
  save: async (jobId: number): Promise<SavedJobResponse> =>
    unwrap(await apiClient.post(`/candidate/saved-jobs/${jobId}`)),

  /** DELETE /api/candidate/saved-jobs/{jobId} */
  unsave: async (jobId: number): Promise<void> => {
    await apiClient.delete(`/candidate/saved-jobs/${jobId}`);
  },
};

export const companyFollowKeys = {
  all: ['company-follows'] as const,
  lists: () => [...companyFollowKeys.all, 'list'] as const,
  list: (page: number, size: number) => [...companyFollowKeys.lists(), page, size] as const,
};

export const companyFollowApi = {
  /** GET /api/candidate/company-follows */
  list: async (page = 0, size = 20): Promise<PageResponse<CompanyFollowResponse>> =>
    unwrap(await apiClient.get('/candidate/company-follows', { params: { page, size } })),

  /** POST /api/candidate/company-follows/{companyId} */
  follow: async (companyId: number): Promise<CompanyFollowResponse> =>
    unwrap(await apiClient.post(`/candidate/company-follows/${companyId}`)),

  /** DELETE /api/candidate/company-follows/{companyId} */
  unfollow: async (companyId: number): Promise<void> => {
    await apiClient.delete(`/candidate/company-follows/${companyId}`);
  },
};
