export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'FREELANCE';

export type RemotePreference = 'ONSITE' | 'HYBRID' | 'REMOTE' | 'ANY';

export interface CandidateProfileResponse {
  userId: number;
  email: string;
  fullName: string;
  headline: string | null;
  phone: string | null;
  address: string | null;
  avatarUrl: string | null;
  discoverable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateCandidateProfileRequest {
  fullName: string;
  headline: string;
  phone: string;
  address: string;
  discoverable: boolean;
}

export interface CandidatePreferenceResponse {
  desiredTitle: string | null;
  preferredLocations: string[] | null;
  employmentTypes: EmploymentType[] | null;
  salaryMin: number | null;
  salaryCurrency: string;
  remotePreference: RemotePreference;
  updatedAt: string | null;
}

export interface UpdateCandidatePreferenceRequest {
  desiredTitle: string;
  preferredLocations: string[];
  employmentTypes: EmploymentType[];
  salaryMin: number | null;
  salaryCurrency: string;
  remotePreference: RemotePreference;
}

export interface NotificationSettingsResponse {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  jobRecommendationsEnabled: boolean;
  updatedAt: string | null;
}

export interface UpdateNotificationSettingsRequest {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  jobRecommendationsEnabled: boolean;
}
