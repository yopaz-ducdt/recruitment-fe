export interface ActiveModelRef {
  id: number;
  modelName: string;
  version: string;
}

/** GET /api/admin/dashboard (UC-52). Counts are live with a 5-minute server cache. */
export interface AdminDashboardResponse {
  usersByRole: Record<string, number>;
  companiesByStatus: Record<string, number>;
  jobsByStatus: Record<string, number>;
  applicationsLast24Hours: number;
  applicationsTotal: number;
  openReports: number;
  failedAiJobs: number;
  activeMatchingModel: ActiveModelRef | null;
}
