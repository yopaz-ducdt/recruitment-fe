import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PublicStats } from '@/types/publicStats';

/** Shared key: all market widgets read the same cached response. */
export const publicStatsKeys = {
  all: ['public-stats'] as const,
};

export const publicStatsApi = {
  /** GET /api/public/stats */
  get: async (): Promise<PublicStats> => unwrap(await apiClient.get('/public/stats')),
};
