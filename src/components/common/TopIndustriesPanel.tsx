import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { publicStatsApi, publicStatsKeys } from '@/services/publicStatsApi';
import { Skeleton } from '@/components/ui/Skeleton';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/jobs/icons';
import { toIndustryTiles } from '@/utils/publicStats';
import { IndustryIcon } from './IndustryIcons';

const PAGE_SIZE = 8;

const arrowClass =
  'flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40';

const toDisplayName = (name: string): string => name.replace(/\s*·\s*/g, ' - ');

export function TopIndustriesPanel() {
  const [page, setPage] = useState(0);
  const { data, isPending, isError } = useQuery({
    queryKey: publicStatsKeys.all,
    queryFn: publicStatsApi.get,
    select: toIndustryTiles,
  });

  const industries = data ?? [];
  const pageCount = Math.max(1, Math.ceil(industries.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = industries.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  return (
    <section
      aria-labelledby="top-industries-title"
      className="rounded-hero border border-line bg-surface p-5 shadow-panel sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="top-industries-title" className="text-lg font-bold text-primary sm:text-xl">
          Top ngành nghề nổi bật
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Trang trước"
            disabled={currentPage === 0}
            onClick={() => setPage(currentPage - 1)}
            className={`${arrowClass} border-line bg-surface text-muted hover:border-primary hover:text-primary`}
          >
            <ChevronLeftIcon className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Trang sau"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage(currentPage + 1)}
            className={`${arrowClass} border-primary bg-surface text-primary hover:bg-primary-soft`}
          >
            <ChevronRightIcon className="size-4" />
          </button>
        </div>
      </div>

      {isPending && (
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" aria-busy="true">
          {Array.from({ length: PAGE_SIZE }).map((_, index) => (
            <Skeleton key={index} className="h-44 rounded-[12px]" />
          ))}
        </div>
      )}

      {isError && (
        <p className="mt-5 text-sm text-muted">
          Chưa tải được danh sách ngành nghề. Vui lòng thử lại sau.
        </p>
      )}

      {data && industries.length === 0 && (
        <p className="mt-5 text-sm text-muted">Chưa có dữ liệu ngành nghề.</p>
      )}

      {data && industries.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((industry) => (
            <Link
              key={industry.id ?? industry.name}
              to={industry.id !== null ? `/jobs?category=${industry.id}` : '/jobs'}
              className="group flex flex-col items-center rounded-[12px] bg-surface-muted px-4 py-6 text-center transition-shadow duration-200 hover:shadow-panel-hover"
            >
              <IndustryIcon name={industry.name} className="size-14 text-primary" />
              <span className="mt-4 w-full truncate text-[15px] font-semibold text-ink-strong transition-colors group-hover:text-primary">
                {toDisplayName(industry.name)}
              </span>
              <span className="mt-1 text-sm font-semibold text-primary tabular-nums">
                {industry.count.toLocaleString('vi-VN')} việc làm
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
