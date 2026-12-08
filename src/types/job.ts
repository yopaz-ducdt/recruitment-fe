export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'FREELANCE';

export type WorkMode = 'ONSITE' | 'HYBRID' | 'REMOTE';

export type ExperienceLevel = 'INTERN' | 'FRESHER' | 'JUNIOR' | 'MIDDLE' | 'SENIOR' | 'LEAD';

export type JobSort = 'RELEVANT' | 'RECENT' | 'SALARY_DESC';

export interface JobCompanySummary {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  isVerified: boolean;
  industry: string | null;
  sizeRange: string | null;
}

export interface JobSummary {
  id: number;
  title: string;
  company: JobCompanySummary;
  categoryId: number;
  categoryName: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  skills: string[];
  openings: number | null;
  publishedAt: string;
  applicationDeadline: string | null;
  isFeatured: boolean;
  isHot: boolean;
  /** Populated by the AI matching phase (UC-29/UC-31); absent on plain search results. */
  matchScore?: number;
}

export interface JobDetail extends JobSummary {
  description: string;
  responsibilities: string | null;
  requirements: string;
  benefits: string;
}

export interface JobSearchFilters {
  keyword: string;
  categoryId: number | null;
  location: string | null;
  salaryMin: number | null;
  experienceLevels: ExperienceLevel[];
  employmentTypes: EmploymentType[];
  workModes: WorkMode[];
  sort: JobSort;
  page: number;
  size: number;
}

export interface JobCategoryOption {
  id: number;
  name: string;
  count: number;
}

export interface JobFilterOptions {
  categories: JobCategoryOption[];
  locations: string[];
  totalJobs: number;
}

export interface ApplyJobRequest {
  jobId: number;
  resumeId: number | null;
  coverLetter: string;
}

export interface ApplyJobResponse {
  applicationId: number;
}
