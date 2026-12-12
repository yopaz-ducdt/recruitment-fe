import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { jobApi, jobKeys } from '@/services/jobApi';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { useJobFilters } from '@/hooks/useJobFilters';
import { useSavedJobs } from '@/hooks/useSavedJobs';
import { useAuth } from '@/hooks/useAuth';
import { JobSearchBar } from '@/components/jobs/JobSearchBar';
import { JobQuickFilterBar } from '@/components/jobs/JobQuickFilterBar';
import { JobResultToolbar } from '@/components/jobs/JobResultToolbar';
import { JobCard } from '@/components/jobs/JobCard';
import { JobPagination } from '@/components/jobs/JobPagination';
import { SearchIcon } from '@/components/jobs/icons';
import { JobMarketBanner } from '@/components/common/JobMarketBanner';
import { OpportunityGrowthChart } from '@/components/common/OpportunityGrowthChart';
import { RecruitmentDemandChart } from '@/components/common/RecruitmentDemandChart';
import { TopIndustriesPanel } from '@/components/common/TopIndustriesPanel';
import { POPULAR_LOCATIONS } from '@/utils/jobFormat';

export const JobList = () => {
  const api = useJobFilters();
  const { filters } = api;
  const { user, isAuthenticated } = useAuth();
  const { toggleSave, isSaved } = useSavedJobs();
  const canSave = !isAuthenticated || user?.role === 'CANDIDATE';

  const categoriesQuery = useQuery({
    queryKey: foundationKeys.categories(),
    queryFn: foundationApi.getCategories,
    staleTime: 10 * 60 * 1000,
  });

  const jobsQuery = useQuery({
    queryKey: jobKeys.list(filters),
    queryFn: () => jobApi.search(filters),
    placeholderData: (previous) => previous,
  });

  const categories = categoriesQuery.data ?? [];

  const handleSearchSubmit = (keyword: string, location: string | null) => {
    api.setKeyword(keyword);
    api.setLocation(location);
  };

  const scrollToResults = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 240, behavior: 'smooth' });
    }
  };

  const handlePageChange = (page: number) => {
    api.setPage(page);
    scrollToResults();
  };

  return (
    <div className="space-y-5">
      <section
        aria-label="Tìm việc làm"
        className="rounded-hero px-5 py-7 text-center text-white shadow-panel sm:px-8 sm:py-9"
        style={{
          background:
            'linear-gradient(180deg, rgb(0 43 51 / 22%) 0%, transparent 100%), linear-gradient(90deg, #008060 21.86%, #2bab60 78.13%)',
        }}
      >
        <h1 className="text-2xl font-bold tracking-tight sm:text-[32px]">
          Việc làm chất lượng cao, tìm nhanh và chính xác
        </h1>
        <p className="mx-auto mt-1.5 max-w-2xl text-center text-sm text-white/85">
          Hàng nghìn tin tuyển dụng mới từ doanh nghiệp uy tín, được AI đối sánh với hồ sơ của bạn.
        </p>

        <div className="mx-auto mt-5 max-w-4xl">
          <JobSearchBar
            key={`${filters.keyword}|${filters.location ?? ''}`}
            keyword={filters.keyword}
            location={filters.location}
            locations={POPULAR_LOCATIONS}
            onSubmit={handleSearchSubmit}
          />
        </div>
      </section>

      <JobQuickFilterBar api={api} />

      <div>
        <div className="space-y-4">
          <JobResultToolbar
            total={jobsQuery.data?.totalElements ?? 0}
            api={api}
            categories={categories}
          />

          {jobsQuery.isPending && (
            <div
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
              aria-busy="true"
              aria-label="Đang tải việc làm"
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="space-y-3 rounded-[12px] border border-line bg-surface p-4">
                  <div className="flex gap-3">
                    <Skeleton className="size-14 shrink-0 rounded-[10px]" />
                    <div className="min-w-0 flex-1 space-y-2 pt-1">
                      <Skeleton className="h-4 w-4/5" />
                      <Skeleton className="h-3.5 w-1/2" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {jobsQuery.isError && (
            <div className="rounded-panel border border-line bg-surface px-5 py-8 text-center">
              <p className="text-sm text-muted">
                Chưa tải được danh sách việc làm. Vui lòng thử lại sau.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void jobsQuery.refetch()}
              >
                Thử lại
              </Button>
            </div>
          )}

          {jobsQuery.isSuccess && jobsQuery.data.items.length === 0 && (
            <div className="rounded-panel border border-dashed border-line bg-surface px-5 py-12 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-surface-muted text-muted">
                <SearchIcon className="size-6" />
              </span>
              <p className="mt-3 text-base font-semibold text-ink-strong">
                Không tìm thấy việc làm phù hợp
              </p>
              <p className="mt-1 text-sm text-muted">
                Hãy thử thay đổi từ khóa hoặc bỏ bớt bộ lọc để mở rộng kết quả.
              </p>
              {api.activeFilterCount > 0 && (
                <Button variant="outline" size="sm" className="mt-4" onClick={api.clearAll}>
                  Xóa tất cả bộ lọc
                </Button>
              )}
            </div>
          )}

          {jobsQuery.isSuccess && jobsQuery.data.items.length > 0 && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {jobsQuery.data.items.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    saved={isSaved(job.id)}
                    onToggleSave={canSave ? () => toggleSave(job.id) : undefined}
                  />
                ))}
              </div>

              <JobPagination
                page={jobsQuery.data.page}
                totalPages={jobsQuery.data.totalPages}
                onChange={handlePageChange}
              />

              <p className="pt-2 text-center text-sm text-muted">
                Bạn đang tìm kiếm cơ hội mới?{' '}
                <Link to="/candidate/resumes" className="font-semibold text-primary hover:text-primary-strong">
                  Tải CV lên
                </Link>{' '}
                để AI gợi ý việc làm phù hợp hơn.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="space-y-5">
        <section
          aria-label="Thị trường việc làm"
          className="overflow-hidden rounded-hero border border-line bg-surface shadow-panel"
        >
          <JobMarketBanner />
          <div className="grid divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <OpportunityGrowthChart />
            <RecruitmentDemandChart />
          </div>
        </section>

        <TopIndustriesPanel />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        <section
          aria-label="Thị trường việc làm"
          className="overflow-hidden rounded-hero border border-line bg-surface shadow-panel"
        >
          <JobMarketBanner />
          <div className="grid divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <OpportunityGrowthChart />
            <RecruitmentDemandChart />
          </div>
        </section>

        <TopIndustriesPanel />
      </div>

      <FilterDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <JobFilterSidebar
          api={api}
          options={optionsQuery.data}
          isLoading={optionsQuery.isPending}
        />
      </FilterDrawer>
    </div>
  );
};
