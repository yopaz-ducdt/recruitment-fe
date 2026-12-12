import type { IndustryJobCount, PublicStats } from '@/types/publicStats';

export interface MarketStatItem {
  key: string;
  label: string;
  value: number;
}

export interface MarketOverview {
  stats: MarketStatItem[];
}

export interface IndustryTile {
  /** Job category id, or null when the backend has no category for the group. */
  id: number | null;
  name: string;
  count: number;
}

export interface TrendPoint {
  label: string;
  value: number;
}

export interface OpportunityTrend {
  points: TrendPoint[];
  totalLast30Days: number;
}

export interface DemandSlice {
  id: number;
  name: string;
  percent: number;
}

export interface RecruitmentDemandView {
  totalJobs: number;
  slices: DemandSlice[];
}

/** Number of named industries shown in the donut before the "other" slice. */
const NAMED_SLICES = 4;
const OTHERS_SLICE_ID = -1;

const sortByCount = (items: IndustryJobCount[]): IndustryJobCount[] =>
  [...items].sort((a, b) => b.count - a.count);

/** Turns an ISO date (yyyy-MM-dd) into a short day label (dd/MM). */
const formatDayMonth = (iso: string): string => {
  const [, month, day] = iso.split('-');
  return `${day}/${month}`;
};

export const toMarketOverview = (stats: PublicStats): MarketOverview => ({
  stats: [
    { key: 'fresh24h', label: 'Việc làm mới 24h', value: stats.newJobsLast24Hours },
    { key: 'hiring', label: 'Việc làm đang tuyển', value: stats.openJobs },
    { key: 'companies', label: 'Công ty đang tuyển', value: stats.hiringCompanies },
  ],
});

export const toIndustryTiles = (stats: PublicStats): IndustryTile[] =>
  sortByCount(stats.jobsByIndustry).map((item) => ({
    id: item.categoryId,
    name: item.name,
    count: item.count,
  }));

export const toOpportunityTrend = (stats: PublicStats): OpportunityTrend => ({
  points: stats.jobTrend.map((day) => ({ label: formatDayMonth(day.date), value: day.count })),
  totalLast30Days: stats.jobTrend.reduce((sum, day) => sum + day.count, 0),
});

/** Share of each industry among all listed industries; the rest is grouped as "other". */
export const toRecruitmentDemand = (stats: PublicStats): RecruitmentDemandView => {
  const ranked = sortByCount(stats.jobsByIndustry);
  const total = ranked.reduce((sum, item) => sum + item.count, 0);
  const share = (count: number): number => (total > 0 ? (count / total) * 100 : 0);

  const named = ranked.slice(0, NAMED_SLICES).map((item, index) => ({
    id: item.categoryId ?? -(index + 2),
    name: item.name,
    percent: share(item.count),
  }));
  const restCount = ranked.slice(NAMED_SLICES).reduce((sum, item) => sum + item.count, 0);
  const slices =
    restCount > 0
      ? [...named, { id: OTHERS_SLICE_ID, name: 'Ngành khác', percent: share(restCount) }]
      : named;

  return { totalJobs: stats.openJobs, slices };
};
