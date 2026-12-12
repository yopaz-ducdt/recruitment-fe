import type { EmploymentType, ExperienceLevel, WorkplaceType } from './job';

export type JobAlertFrequency = 'INSTANT' | 'DAILY' | 'WEEKLY';

export interface JobAlertFilters {
  keyword: string | null;
  skillIds: number[] | null;
  location: string | null;
  employmentType: EmploymentType | null;
  workplaceType: WorkplaceType | null;
  experienceLevel: ExperienceLevel | null;
  salaryMin: number | null;
  salaryCurrency: string | null;
  categoryId: number | null;
}

export interface JobAlertResponse {
  id: number;
  name: string;
  filters: JobAlertFilters;
  frequency: JobAlertFrequency;
  enabled: boolean;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobAlertRequest {
  name: string;
  filters: JobAlertFilters;
  frequency?: JobAlertFrequency;
}

export interface UpdateJobAlertRequest {
  name?: string;
  filters?: JobAlertFilters;
  frequency?: JobAlertFrequency;
  enabled?: boolean;
}
