import type { JobSummary, PublicCompany } from './job';

export interface SavedJobResponse {
  savedAt: string;
  available: boolean;
  job: JobSummary;
}

export interface CompanyFollowResponse {
  followedAt: string;
  available: boolean;
  openJobCount: number;
  company: PublicCompany;
}
