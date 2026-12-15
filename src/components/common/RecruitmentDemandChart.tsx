import { useQuery } from '@tanstack/react-query';
import { publicStatsApi, publicStatsKeys } from '@/services/publicStatsApi';
import { toRecruitmentDemand } from '@/utils/publicStats';
import { Skeleton } from '@/components/ui/Skeleton';

const COLORS = ['#00b14f', '#15bf61', '#57d991', '#9ce8bf', '#d5f5e3'];
const RADIUS = 54;
const STROKE = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function RecruitmentDemandChart() {
  const { data, isPending, isError } = useQuery({
    queryKey: publicStatsKeys.all,
    queryFn: publicStatsApi.get,
    select: toRecruitmentDemand,
  });

  const slices = data?.slices ?? [];
  const segments = slices.map((slice, index) => {
    const length = (slice.percent / 100) * CIRCUMFERENCE;
    const visible = Math.max(length - 3, 0);
    const previousPercent = slices
      .slice(0, index)
      .reduce((sum, item) => sum + item.percent, 0);
    return {
      id: slice.id,
      name: slice.name,
      percent: slice.percent,
      color: COLORS[index % COLORS.length],
      dash: `${visible} ${CIRCUMFERENCE - visible}`,
      offset: -((previousPercent / 100) * CIRCUMFERENCE),
    };
  });

  return (
    <section aria-label="Nhu cầu tuyển dụng theo ngành" className="flex flex-col p-5">
      <div>
        <h2 className="text-base font-bold text-ink-strong">Nhu cầu tuyển dụng theo ngành</h2>
        <p className="mt-1 text-xs text-muted">
          {!isPending && !isError && data
            ? `${data.totalJobs.toLocaleString('vi-VN')} tin đang tuyển`
            : 'Tỉ trọng tin tuyển dụng theo ngành'}
        </p>
      </div>

      <div className="mt-4 flex flex-1 flex-col items-center gap-5 sm:flex-row">
        {isPending && (
          <>
            <Skeleton className="size-36 shrink-0 rounded-full" />
            <div className="w-full space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/6" />
            </div>
          </>
        )}

        {isError && (
          <p className="py-8 text-sm text-muted">Chưa tải được dữ liệu nhu cầu tuyển dụng.</p>
        )}

        {!isPending && !isError && data && (
          <>
            <div className="relative shrink-0">
              <svg
                role="img"
                aria-label="Tỉ trọng nhu cầu tuyển dụng theo ngành"
                viewBox="0 0 140 140"
                className="size-36 -rotate-90"
              >
                <circle cx="70" cy="70" r={RADIUS} fill="none" stroke="#f2f4f5" strokeWidth={STROKE} />
                {segments.map((segment) => (
                  <circle
                    key={segment.id}
                    cx="70"
                    cy="70"
                    r={RADIUS}
                    fill="none"
                    stroke={segment.color}
                    strokeWidth={STROKE}
                    strokeDasharray={segment.dash}
                    strokeDashoffset={segment.offset}
                    strokeLinecap="round"
                  />
                ))}
              </svg>
            </div>

            <ul className="w-full space-y-2.5">
              {segments.map((segment) => (
                <li key={segment.id} className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: segment.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm text-ink">{segment.name}</span>
                  <span className="shrink-0 text-sm font-semibold text-ink-strong tabular-nums">
                    {segment.percent.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
