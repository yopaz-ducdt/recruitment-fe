import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { marketApi, marketKeys } from '@/services/marketApi';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

export function TopIndustriesPanel() {
  const { data, isPending, isError } = useQuery({
    queryKey: marketKeys.topIndustries(),
    queryFn: marketApi.getTopIndustries,
  });

  return (
    <Card padding="none" className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-base font-bold text-ink-strong">Top ngành nghề nổi bật</h2>
        <Link
          to="/jobs"
          className="text-xs font-semibold text-primary hover:text-primary-hover"
        >
          Xem tất cả
        </Link>
      </div>

      <div className="flex-1 divide-y divide-line">
        {isPending &&
          Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 px-5 py-3">
              <Skeleton className="size-6 rounded-full" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-14" />
            </div>
          ))}

        {isError && (
          <p className="px-5 py-6 text-sm text-muted">
            Chưa tải được danh sách ngành nghề. Vui lòng thử lại sau.
          </p>
        )}

        {data?.map((industry, index) => (
          <Link
            key={industry.id}
            to={`/jobs?q=${encodeURIComponent(industry.name.split('·')[0].trim())}`}
            className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-primary-soft/60"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-bold text-ink-strong tabular-nums">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
              {industry.name}
            </span>
            <span className="shrink-0 text-xs font-semibold text-primary tabular-nums">
              {industry.jobCount.toLocaleString('vi-VN')} việc
            </span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
