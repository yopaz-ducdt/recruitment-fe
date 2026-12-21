import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type { JobDetail, JobSearchFilters, JobSummary } from '@/types/job';

export const jobKeys = {
  all: ['jobs'] as const,
  lists: () => [...jobKeys.all, 'list'] as const,
  list: (filters: JobSearchFilters) => [...jobKeys.lists(), filters] as const,
  details: () => [...jobKeys.all, 'detail'] as const,
  detail: (id: number) => [...jobKeys.details(), id] as const,
};

/** Mirrors the query parameters of `JobSearchRequest` in the backend. */
const toQueryParams = (filters: JobSearchFilters): Record<string, string | number> => {
  const params: Record<string, string | number> = {
    page: filters.page,
    size: filters.size,
  };
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim();
  if (filters.skills.length > 0) {
    params.skillIds = filters.skills.map((skill) => skill.skillId).join(',');
  }
  if (filters.location) params.location = filters.location;
  if (filters.employmentType) params.employmentType = filters.employmentType;
  if (filters.workplaceType) params.workplaceType = filters.workplaceType;
  if (filters.experienceLevel) params.experienceLevel = filters.experienceLevel;
  if (filters.salaryMin !== null) {
    params.salaryMin = filters.salaryMin;
    params.salaryCurrency = filters.salaryCurrency;
  }
  if (filters.categoryId !== null) params.categoryId = filters.categoryId;
  if (filters.sort !== 'NEWEST') {
    params.sort = filters.sort;
    params.salaryCurrency = filters.salaryCurrency;
  }
  return params;
};

export const jobApi = {
  /** GET /api/jobs — published jobs of verified companies, ordered by `sort`. */
  search: async (filters: JobSearchFilters): Promise<PageResponse<JobSummary>> =>
    unwrap(await apiClient.get('/jobs', { params: toQueryParams(filters) })),

  /** GET /api/jobs/{id} — job detail; a candidate session also records a VIEW event. */
  getDetail: async (id: number): Promise<JobDetail> =>
    unwrap(await apiClient.get(`/jobs/${id}`)),
};
