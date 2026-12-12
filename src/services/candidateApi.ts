import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  CandidatePreferenceResponse,
  CandidateProfileResponse,
  NotificationSettingsResponse,
  UpdateCandidatePreferenceRequest,
  UpdateCandidateProfileRequest,
  UpdateNotificationSettingsRequest,
} from '@/types/candidate';

export const candidateKeys = {
  all: ['candidate'] as const,
  profile: () => [...candidateKeys.all, 'profile'] as const,
  preferences: () => [...candidateKeys.all, 'preferences'] as const,
  notificationSettings: () => [...candidateKeys.all, 'notification-settings'] as const,
};

export const candidateApi = {
  getProfile: async (): Promise<CandidateProfileResponse> =>
    unwrap(await apiClient.get('/candidate/profile')),

  saveProfile: async (payload: UpdateCandidateProfileRequest): Promise<CandidateProfileResponse> =>
    unwrap(await apiClient.put('/candidate/profile', payload)),

  uploadAvatar: async (file: File): Promise<CandidateProfileResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    return unwrap(await apiClient.put('/candidate/profile/avatar', formData));
  },

  getPreferences: async (): Promise<CandidatePreferenceResponse> =>
    unwrap(await apiClient.get('/candidate/preferences')),

  savePreferences: async (
    payload: UpdateCandidatePreferenceRequest,
  ): Promise<CandidatePreferenceResponse> =>
    unwrap(await apiClient.put('/candidate/preferences', payload)),

  getNotificationSettings: async (): Promise<NotificationSettingsResponse> =>
    unwrap(await apiClient.get('/me/notification-settings')),

  saveNotificationSettings: async (
    payload: UpdateNotificationSettingsRequest,
  ): Promise<NotificationSettingsResponse> =>
    unwrap(await apiClient.put('/me/notification-settings', payload)),
};

export interface PagedQuery {
  page?: number;
  size?: number;
}

export type { PageResponse };
