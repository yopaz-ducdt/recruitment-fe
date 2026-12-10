import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  ResumeAnalysisResponse,
  ResumeFileResponse,
  ResumeResponse,
  ResumeUploadResponse,
} from '@/types/resume';

export const resumeKeys = {
  all: ['resumes'] as const,
  lists: () => [...resumeKeys.all, 'list'] as const,
  list: (page: number, size: number) => [...resumeKeys.lists(), page, size] as const,
  fileLink: (id: number) => [...resumeKeys.all, 'file-link', id] as const,
  analysis: (id: number) => [...resumeKeys.all, 'analysis', id] as const,
};

export const resumeApi = {
  list: async (page = 0, size = 20): Promise<PageResponse<ResumeResponse>> =>
    unwrap(await apiClient.get('/candidate/resumes', { params: { page, size } })),

  upload: async (file: File, onProgress?: (percent: number) => void): Promise<ResumeUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    return unwrap(
      await apiClient.post('/candidate/resumes', formData, {
        onUploadProgress: (event) => {
          if (onProgress && event.total) {
            onProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      }),
    );
  },

  getFileLink: async (id: number): Promise<ResumeFileResponse> =>
    unwrap(await apiClient.get(`/candidate/resumes/${id}/file`)),

  setDefault: async (id: number): Promise<ResumeResponse> =>
    unwrap(await apiClient.patch(`/candidate/resumes/${id}/default`)),

  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/candidate/resumes/${id}`);
  },

  /** GET /api/candidate/resumes/{id}/analysis (UC-22) — 409 while the CV is not analyzed. */
  getAnalysis: async (id: number): Promise<ResumeAnalysisResponse> =>
    unwrap(await apiClient.get(`/candidate/resumes/${id}/analysis`)),

  /** PATCH /api/candidate/resumes/{id}/skills — replaces the CV skill list (max 50). */
  updateSkills: async (id: number, skillIds: number[]): Promise<ResumeAnalysisResponse> =>
    unwrap(
      await apiClient.patch(`/candidate/resumes/${id}/skills`, {
        skills: skillIds.map((skillId) => ({ skillId })),
      }),
    ),
};
