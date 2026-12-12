import type { JobStatus } from './job';
import type { MatchStatus, RecommendationReason } from './matching';

export type ApplicationStatus =
  | 'APPLIED'
  | 'REVIEWING'
  | 'INTERVIEWING'
  | 'OFFERED'
  | 'HIRED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface ApplicationJobRef {
  id: number;
  slug: string;
  title: string;
  status: JobStatus;
  companyId: number;
  companyName: string;
}

export interface ApplicationResumeRef {
  id: number;
  originalFilename: string;
}

export interface CandidateApplicationResponse {
  id: number;
  status: ApplicationStatus;
  coverLetter: string | null;
  appliedAt: string;
  updatedAt: string;
  job: ApplicationJobRef;
  resume: ApplicationResumeRef | null;
}

export interface ApplicationHistoryResponse {
  oldStatus: ApplicationStatus | null;
  newStatus: ApplicationStatus;
  note: string | null;
  changedAt: string;
}

export interface SubmitApplicationRequest {
  jobId: number;
  resumeId: number;
  coverLetter: string;
}

export interface ApplicantResponse {
  userId: number;
  email: string;
  fullName: string | null;
  headline: string | null;
  phone: string | null;
}

export interface RecruiterApplicationResponse {
  id: number;
  jobId: number;
  status: ApplicationStatus;
  coverLetter: string | null;
  appliedAt: string;
  updatedAt: string;
  candidate: ApplicantResponse;
  resume: ApplicationResumeRef | null;
  matchStatus: MatchStatus;
  score: number | null;
}

export interface ChangeApplicationStatusRequest {
  status: ApplicationStatus;
  note: string;
}

export interface ApplicationMatchResponse {
  applicationId: number;
  jobId: number;
  resumeId: number;
  status: MatchStatus;
  score: number | null;
  reason: RecommendationReason | null;
  summary: string | null;
  computedAt: string | null;
}

export interface JobCandidateMatchResponse {
  candidateId: number;
  fullName: string | null;
  headline: string | null;
  resumeId: number;
  score: number;
  reason: RecommendationReason | null;
  summary: string | null;
}
