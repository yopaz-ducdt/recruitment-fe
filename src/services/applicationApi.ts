import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  ApplicationHistoryResponse,
  ApplicationMatchResponse,
  ApplicationStatus,
  CandidateApplicationResponse,
  ChangeApplicationStatusRequest,
  JobCandidateMatchResponse,
  RecruiterApplicationResponse,
  SubmitApplicationRequest,
} from '@/types/application';
import type { ResumeFileResponse } from '@/types/resume';

export const applicationKeys = {
  all: ['applications'] as const,
  mine: (status: ApplicationStatus | null, page: number, size: number) =>
    [...applicationKeys.all, 'mine', status, page, size] as const,
  history: (id: number) => [...applicationKeys.all, 'history', id] as const,
  recruiterLists: () => [...applicationKeys.all, 'recruiter'] as const,
  recruiterList: (
    jobId: number,
    status: ApplicationStatus | null,
    page: number,
    size: number,
  ) => [...applicationKeys.recruiterLists(), jobId, status, page, size] as const,
  matches: (jobId: number, minScore: number | null, page: number, size: number) =>
    [...applicationKeys.all, 'matches', jobId, minScore, page, size] as const,
  match: (id: number) => [...applicationKeys.all, 'match', id] as const,
};

export const applicationApi = {
  /** POST /api/candidate/applications (UC-34). */
  submit: async (payload: SubmitApplicationRequest): Promise<CandidateApplicationResponse> =>
    unwrap(await apiClient.post('/candidate/applications', payload)),

  /** GET /api/candidate/applications (UC-34/UC-35). */
  listMine: async (
    status: ApplicationStatus | null,
    page = 0,
    size = 10,
  ): Promise<PageResponse<CandidateApplicationResponse>> =>
    unwrap(
      await apiClient.get('/candidate/applications', {
        params: { ...(status ? { status } : {}), page, size },
      }),
    ),

  /** PATCH /api/candidate/applications/{id}/withdraw */
  withdraw: async (id: number): Promise<CandidateApplicationResponse> =>
    unwrap(await apiClient.patch(`/candidate/applications/${id}/withdraw`)),

  /** GET /api/candidate/applications/{id}/history — oldest first, submission included. */
  getHistory: async (id: number): Promise<ApplicationHistoryResponse[]> =>
    unwrap(await apiClient.get(`/candidate/applications/${id}/history`)),

  /** GET /api/recruiter/jobs/{jobId}/applications (UC-36). */
  listForJob: async (
    jobId: number,
    status: ApplicationStatus | null,
    page = 0,
    size = 10,
  ): Promise<PageResponse<RecruiterApplicationResponse>> =>
    unwrap(
      await apiClient.get(`/recruiter/jobs/${jobId}/applications`, {
        params: { ...(status ? { status } : {}), page, size },
      }),
    ),

  /** GET /api/recruiter/jobs/{jobId}/matches — non-applicant candidates, discoverable profiles only. */
  listMatches: async (
    jobId: number,
    minScore: number | null,
    page = 0,
    size = 10,
  ): Promise<PageResponse<JobCandidateMatchResponse>> =>
    unwrap(
      await apiClient.get(`/recruiter/jobs/${jobId}/matches`, {
        params: {
          ...(minScore !== null ? { minScore } : {}),
          page,
          size,
        },
      }),
    ),

  /** PATCH /api/recruiter/applications/{id}/status (UC-37). */
  changeStatus: async (
    id: number,
    payload: ChangeApplicationStatusRequest,
  ): Promise<RecruiterApplicationResponse> =>
    unwrap(await apiClient.patch(`/recruiter/applications/${id}/status`, payload)),

  /** GET /api/recruiter/applications/{id}/match — READY | PENDING | UNAVAILABLE. */
  getMatch: async (id: number): Promise<ApplicationMatchResponse> =>
    unwrap(await apiClient.get(`/recruiter/applications/${id}/match`)),

  /** GET /api/recruiter/applications/{id}/resume — signed URL valid for 5 minutes. */
  getResumeLink: async (id: number): Promise<ResumeFileResponse> =>
    unwrap(await apiClient.get(`/recruiter/applications/${id}/resume`)),
};
