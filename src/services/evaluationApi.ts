import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { EvaluationK, EvaluationResponse } from '@/types/evaluation';

export const evaluationKeys = {
  all: ['evaluation'] as const,
  detail: (k: EvaluationK) => [...evaluationKeys.all, k] as const,
};

export const evaluationApi = {
  /** GET /api/admin/evaluation?k= (the backend uses the active model version). */
  get: async (k: EvaluationK): Promise<EvaluationResponse> =>
    unwrap(await apiClient.get('/admin/evaluation', { params: { k } })),
};
