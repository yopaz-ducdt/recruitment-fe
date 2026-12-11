import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  ChangeJobStatusRequest,
  JobRequest,
  JobSkillInput,
  RecruiterJob,
  RecruiterJobQuery,
  RecruiterJobSummary,
} from '@/types/job';

export const recruiterJobKeys = {
  all: ['recruiter-jobs'] as const,
  lists: () => [...recruiterJobKeys.all, 'list'] as const,
  list: (query: RecruiterJobQuery) => [...recruiterJobKeys.lists(), query] as const,
  details: () => [...recruiterJobKeys.all, 'detail'] as const,
  detail: (id: number) => [...recruiterJobKeys.details(), id] as const,
};

const toQueryParams = (query: RecruiterJobQuery): Record<string, string | number> => ({
  ...(query.status ? { status: query.status } : {}),
  ...(query.mine ? { mine: 'true' } : {}),
  page: query.page,
  size: query.size,
});

export const recruiterJobApi = {
  /** GET /api/recruiter/jobs */
  list: async (query: RecruiterJobQuery): Promise<PageResponse<RecruiterJobSummary>> =>
    unwrap(await apiClient.get('/recruiter/jobs', { params: toQueryParams(query) })),

  /** GET /api/recruiter/jobs/{id} */
  get: async (id: number): Promise<RecruiterJob> =>
    unwrap(await apiClient.get(`/recruiter/jobs/${id}`)),

  /** POST /api/recruiter/jobs — creates a DRAFT. */
  create: async (payload: JobRequest): Promise<RecruiterJob> =>
    unwrap(await apiClient.post('/recruiter/jobs', payload)),

  /** PUT /api/recruiter/jobs/{id} — only DRAFT or PAUSED jobs are editable. */
  update: async (id: number, payload: JobRequest): Promise<RecruiterJob> =>
    unwrap(await apiClient.put(`/recruiter/jobs/${id}`, payload)),

  /** PUT /api/recruiter/jobs/{id}/skills — max 20 skills, weight 0.10–10.00. */
  updateSkills: async (id: number, skills: JobSkillInput[]): Promise<RecruiterJob> =>
    unwrap(await apiClient.put(`/recruiter/jobs/${id}/skills`, { skills })),

  /** PATCH /api/recruiter/jobs/{id}/status — PUBLISH | PAUSE | CLOSE. */
  changeStatus: async (id: number, payload: ChangeJobStatusRequest): Promise<RecruiterJob> =>
    unwrap(await apiClient.patch(`/recruiter/jobs/${id}/status`, payload)),
};
