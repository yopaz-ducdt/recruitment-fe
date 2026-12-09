export type MarketTrend = 'UP' | 'DOWN' | 'FLAT';

export interface JobMarketStat {
  key: string;
  label: string;
  value: number;
  trend: MarketTrend;
  changePercent: number | null;
}

export interface JobMarketSummary {
  date: string;
  stats: JobMarketStat[];
}

export interface TopIndustry {
  id: number;
  name: string;
  slug: string;
  jobCount: number;
  growthPercent: number | null;
}

export interface OpportunityGrowthPoint {
  label: string;
  value: number;
}

export interface OpportunityGrowth {
  growthPercent: number;
  points: OpportunityGrowthPoint[];
}

export interface RecruitmentDemandSlice {
  id: number;
  name: string;
  percent: number;
}

export interface RecruitmentDemand {
  totalJobs: number;
  slices: RecruitmentDemandSlice[];
}
