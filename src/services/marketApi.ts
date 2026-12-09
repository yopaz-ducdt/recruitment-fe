import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { ApiResponse } from '@/types/api';
import type {
  JobMarketSummary,
  OpportunityGrowth,
  RecruitmentDemand,
  TopIndustry,
} from '@/types/market';

export const marketKeys = {
  all: ['market'] as const,
  summary: () => [...marketKeys.all, 'summary'] as const,
  topIndustries: () => [...marketKeys.all, 'top-industries'] as const,
  opportunityGrowth: () => [...marketKeys.all, 'opportunity-growth'] as const,
  recruitmentDemand: () => [...marketKeys.all, 'recruitment-demand'] as const,
};

// The backend endpoints below do not exist yet. Keep this flag on until they ship,
// then flip it off without touching any component.
const USE_FAKE_DATA = true;

const todayIso = (): string => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
};

const fakeSummary = (): JobMarketSummary => ({
  date: todayIso(),
  stats: [
    { key: 'latest', label: 'Việc làm mới nhất', value: 12832, trend: 'UP', changePercent: 2.1 },
    { key: 'fresh24h', label: 'Việc làm mới 24h', value: 1280, trend: 'UP', changePercent: 7.5 },
    { key: 'hiring', label: 'Việc làm đang tuyển', value: 12450, trend: 'UP', changePercent: 3.2 },
    { key: 'companies', label: 'Công ty đang tuyển', value: 3900, trend: 'FLAT', changePercent: null },
  ],
});

const fakeTopIndustries: TopIndustry[] = [
  { id: 1, name: 'IT · Phần mềm', slug: 'it-phan-mem', jobCount: 2145, growthPercent: 12.4 },
  { id: 2, name: 'Kinh doanh · Bán hàng', slug: 'kinh-doanh-ban-hang', jobCount: 1876, growthPercent: 8.1 },
  { id: 3, name: 'Marketing · Truyền thông', slug: 'marketing-truyen-thong', jobCount: 1234, growthPercent: 6.7 },
  { id: 4, name: 'Kế toán · Tài chính', slug: 'ke-toan-tai-chinh', jobCount: 987, growthPercent: 2.3 },
  { id: 5, name: 'Nhân sự · Hành chính', slug: 'nhan-su-hanh-chinh', jobCount: 842, growthPercent: 4.9 },
  { id: 6, name: 'Kỹ thuật · Cơ khí', slug: 'ky-thuat-co-khi', jobCount: 705, growthPercent: -1.8 },
  { id: 7, name: 'Chăm sóc khách hàng', slug: 'cham-soc-khach-hang', jobCount: 634, growthPercent: 3.6 },
  { id: 8, name: 'Thiết kế · Sáng tạo', slug: 'thiet-ke-sang-tao', jobCount: 512, growthPercent: 5.2 },
];

const fakeOpportunityGrowth: OpportunityGrowth = {
  growthPercent: 22.1,
  points: [
    { label: 'T7', value: 10200 },
    { label: 'T8', value: 10750 },
    { label: 'T9', value: 11280 },
    { label: 'T10', value: 11640 },
    { label: 'T11', value: 12010 },
    { label: 'T12', value: 12450 },
  ],
};

const fakeRecruitmentDemand: RecruitmentDemand = {
  totalJobs: 12450,
  slices: [
    { id: 1, name: 'IT · Phần mềm', percent: 34 },
    { id: 2, name: 'Kinh doanh · Bán hàng', percent: 24 },
    { id: 3, name: 'Marketing · Truyền thông', percent: 16 },
    { id: 4, name: 'Kế toán · Tài chính', percent: 14 },
    { id: 5, name: 'Ngành khác', percent: 12 },
  ],
};

export const marketApi = {
  /** GET /api/jobs/market-summary — backend contract pending. */
  getSummary: async (): Promise<JobMarketSummary> =>
    USE_FAKE_DATA
      ? fakeSummary()
      : unwrap(await apiClient.get<ApiResponse<JobMarketSummary>>('/jobs/market-summary')),

  /** GET /api/jobs/top-industries — backend contract pending. */
  getTopIndustries: async (): Promise<TopIndustry[]> =>
    USE_FAKE_DATA
      ? fakeTopIndustries
      : unwrap(await apiClient.get<ApiResponse<TopIndustry[]>>('/jobs/top-industries')),

  /** GET /api/jobs/opportunity-growth — backend contract pending. */
  getOpportunityGrowth: async (): Promise<OpportunityGrowth> =>
    USE_FAKE_DATA
      ? fakeOpportunityGrowth
      : unwrap(await apiClient.get<ApiResponse<OpportunityGrowth>>('/jobs/opportunity-growth')),

  /** GET /api/jobs/recruitment-demand — backend contract pending. */
  getRecruitmentDemand: async (): Promise<RecruitmentDemand> =>
    USE_FAKE_DATA
      ? fakeRecruitmentDemand
      : unwrap(await apiClient.get<ApiResponse<RecruitmentDemand>>('/jobs/recruitment-demand')),
};
