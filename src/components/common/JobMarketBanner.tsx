import { useQuery } from '@tanstack/react-query';
import { marketApi, marketKeys } from '@/services/marketApi';
import { Skeleton } from '@/components/ui/Skeleton';
import { TrendTag } from './TrendTag';
import type { JobMarketStat } from '@/types/market';

const formatDate = (iso: string): string => {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
};

const formatValue = (value: number): string => value.toLocaleString('vi-VN');

function MarketStat({ stat }: { stat: JobMarketStat }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-white/70">{stat.label}</span>
      <span className="flex items-baseline gap-2">
        <span className="text-lg font-bold text-[#57d991] tabular-nums">
          {formatValue(stat.value)}
        </span>
        <TrendTag trend={stat.trend} changePercent={stat.changePercent} tone="light" />
      </span>
    </div>
  );
}

export function JobMarketBanner() {
  const { data, isPending, isError } = useQuery({
    queryKey: marketKeys.summary(),
    queryFn: marketApi.getSummary,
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
            <span className="text-[#57d991] tabular-nums">{formatDate(data.date)}</span>
          )}
        </h2>

        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 lg:min-w-[520px]">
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
