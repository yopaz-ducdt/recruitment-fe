import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type {
  RecommendationFeedbackRequest,
  RecommendationListResponse,
} from '@/types/recommendation';

export const recommendationKeys = {
  all: ['recommendations'] as const,
  mine: () => [...recommendationKeys.all, 'mine'] as const,
};

export const recommendationApi = {
  /** GET /api/me/recommendations — 404 RESUME_NOT_PROCESSED when the default CV has no embedding yet. */
  getMine: async (): Promise<RecommendationListResponse> =>
    unwrap(await apiClient.get('/me/recommendations')),

  /** POST /api/me/recommendations/feedback — CLICK or DISMISS. */
  feedback: async (payload: RecommendationFeedbackRequest): Promise<void> => {
    await apiClient.post('/me/recommendations/feedback', payload);
  },
};
