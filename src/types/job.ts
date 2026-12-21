export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'FREELANCE';

export type WorkplaceType = 'ONSITE' | 'HYBRID' | 'REMOTE';

export type ExperienceLevel =
  | 'NO_EXPERIENCE'
  | 'JUNIOR'
  | 'MIDDLE'
  | 'SENIOR'
  | 'LEAD'
  | 'MANAGER';

export type JobStatus = 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'CLOSED' | 'EXPIRED';

export type JobStatusAction = 'PUBLISH' | 'PAUSE' | 'CLOSE';

export interface JobCategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface PublicJobSkill {
  skillId: number;
  name: string;
  isRequired: boolean;
}

export interface PublicCompany {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  industry: string | null;
  sizeRange: string | null;
  address: string | null;
  website: string | null;
  description: string | null;
}

export interface JobSummary {
  id: number;
  slug: string;
  title: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  experienceLevel: ExperienceLevel | null;
  minExperienceMonths: number;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  location: string | null;
  publishedAt: string;
  expiresAt: string | null;
  category: JobCategoryRef | null;
  skills: PublicJobSkill[];
  company: PublicCompany;
}

export interface JobDetail extends JobSummary {
  description: string;
  requirements: string | null;
  benefits: string | null;
  openings: number;
}

/** A skill chosen in a filter, kept with its name so the URL alone can render the active chip. */
export interface SelectedSkill {
  skillId: number;
  name: string;
}

/** Query of `GET /api/jobs`; every field mirrors `JobSearchRequest` in the backend. */
export type JobSort = 'NEWEST' | 'SALARY_DESC';

export interface JobSearchFilters {
  keyword: string;
  skills: SelectedSkill[];
  location: string | null;
  employmentType: EmploymentType | null;
  workplaceType: WorkplaceType | null;
  experienceLevel: ExperienceLevel | null;
  salaryMin: number | null;
  salaryCurrency: string;
  categoryId: number | null;
  sort: JobSort;
  page: number;
  size: number;
}

// --- Recruiter job management (UC-23 → UC-25) ---

export interface JobSkillResponse {
  skillId: number;
  name: string;
  category: string | null;
  isRequired: boolean;
  weight: number;
}

export interface JobCreator {
  userId: number;
  fullName: string | null;
}

export interface RecruiterJobSummary {
  id: number;
  slug: string;
  title: string;
  status: JobStatus;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  location: string | null;
  skillCount: number;
  createdBy: JobCreator;
  publishedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecruiterJob {
  id: number;
  slug: string;
  title: string;
  status: JobStatus;
  description: string;
  requirements: string | null;
  benefits: string | null;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  experienceLevel: ExperienceLevel | null;
  minExperienceMonths: number;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  location: string | null;
  openings: number;
  category: JobCategoryRef | null;
  skills: JobSkillResponse[];
  createdBy: JobCreator;
  publishedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobRequest {
  title: string;
  description: string;
  requirements: string;
  benefits: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  experienceLevel: ExperienceLevel | null;
  minExperienceMonths: number;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  location: string;
  openings: number;
  categoryId: number | null;
}

export interface JobSkillInput {
  skillId: number;
  isRequired: boolean;
  weight: number;
}

export interface UpdateJobSkillsRequest {
  skills: JobSkillInput[];
}

export interface ChangeJobStatusRequest {
  action: JobStatusAction;
  expiresAt?: string | null;
}

export interface RecruiterJobQuery {
  status: JobStatus | null;
  mine: boolean;
  page: number;
  size: number;
}
