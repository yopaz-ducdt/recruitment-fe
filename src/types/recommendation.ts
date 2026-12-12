import type { JobSummary } from './job';
import type { RecommendationReason } from './matching';

export type RecommendationStatus = 'PENDING' | 'READY';

export type RecommendationAction = 'CLICK' | 'DISMISS';

export interface RecommendationResumeResponse {
  id: number;
  originalFilename: string;
}

export interface RecommendationItemResponse {
  rank: number;
  score: number;
  job: JobSummary;
  reason: RecommendationReason | null;
  summary: string | null;
}

export interface RecommendationListResponse {
  batchId: string | null;
  generatedAt: string | null;
  status: RecommendationStatus;
  resume: RecommendationResumeResponse;
  items: RecommendationItemResponse[];
}

export interface RecommendationFeedbackRequest {
  batchId: string;
  jobId: number;
  action: RecommendationAction;
}
