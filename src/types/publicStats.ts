/** Response of GET /api/public/stats (PublicStatsResponse in the backend). */
export interface DailyJobCount {
  /** ISO date, yyyy-MM-dd. */
  date: string;
  count: number;
}

export interface IndustryJobCount {
  categoryId: number | null;
  name: string;
  count: number;
}

export interface LatestJob {
  id: number;
  title: string;
  companyName: string;
  location: string | null;
  /** ISO date-time, yyyy-MM-ddTHH:mm:ss. */
  publishedAt: string;
}

export interface PublicStats {
  newJobsLast24Hours: number;
  openJobs: number;
  hiringCompanies: number;
  /** One entry per day for the last 30 days, with 0 for days without postings. */
  jobTrend: DailyJobCount[];
  jobsByIndustry: IndustryJobCount[];
  latestJobs: LatestJob[];
}
