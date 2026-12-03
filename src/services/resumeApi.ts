import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  ResumeFileResponse,
  ResumeResponse,
  ResumeUploadResponse,
} from '@/types/resume';

export const resumeKeys = {
  all: ['resumes'] as const,
  lists: () => [...resumeKeys.all, 'list'] as const,
  list: (page: number, size: number) => [...resumeKeys.lists(), page, size] as const,
  fileLink: (id: number) => [...resumeKeys.all, 'file-link', id] as const,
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
};
