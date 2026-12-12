import type { JobStatus } from './job';

export interface JobApplicationCount {
  jobId: number;
  title: string;
  status: JobStatus;
  applicationCount: number;
}

/** GET /api/recruiter/dashboard (UC-52). Counts only jobs the recruiter posted. */
export interface RecruiterDashboardResponse {
  jobsByStatus: Record<string, number>;
  applicationsByStatus: Record<string, number>;
  totalApplications: number;
  jobs: JobApplicationCount[];
}
