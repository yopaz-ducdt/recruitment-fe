import { useQuery } from '@tanstack/react-query';
import { publicStatsApi, publicStatsKeys } from '@/services/publicStatsApi';
import { toMarketOverview, type MarketStatItem } from '@/utils/publicStats';
import { Skeleton } from '@/components/ui/Skeleton';

const formatValue = (value: number): string => value.toLocaleString('vi-VN');

const todayLabel = (): string => new Date().toLocaleDateString('vi-VN');

function MarketStat({ stat }: { stat: MarketStatItem }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-white/70">{stat.label}</span>
      <span className="text-lg font-bold text-[#57d991] tabular-nums">{formatValue(stat.value)}</span>
    </div>
  );
}

export function JobMarketBanner() {
  const { data, isPending, isError } = useQuery({
    queryKey: publicStatsKeys.all,
    queryFn: publicStatsApi.get,
    select: toMarketOverview,
  });

  return (
    <section
      aria-label="Thị trường việc làm hôm nay"
      className="bg-[linear-gradient(88.81deg,#08413b_6.37%,#209159_66.46%)] px-5 py-5 text-white"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-lg font-semibold tracking-tight lg:whitespace-nowrap">
          Thị trường việc làm hôm nay{' '}
          {!isPending && !isError && data && (
            <span className="text-[#57d991] tabular-nums">{todayLabel()}</span>
          )}
        </h2>

        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 lg:min-w-[440px]">
          {isPending && (
            <>
              <Skeleton className="h-6 w-40 bg-white/15" />
              <Skeleton className="h-6 w-40 bg-white/15" />
              <Skeleton className="h-6 w-40 bg-white/15" />
            </>
          )}
          {isError && (
            <span className="text-sm text-white/80">
              Chưa tải được số liệu thị trường. Vui lòng thử lại sau.
            </span>
          )}
          {data?.stats.map((stat) => <MarketStat key={stat.key} stat={stat} />)}
        </div>
      </div>
    </section>
  );
}
