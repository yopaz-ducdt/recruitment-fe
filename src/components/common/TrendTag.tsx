import type { MarketTrend } from '@/types/market';

type TrendTagProps = {
  trend: MarketTrend;
  changePercent: number | null;
  tone?: 'light' | 'dark';
};

export function TrendTag({ trend, changePercent, tone = 'dark' }: TrendTagProps) {
  if (trend === 'FLAT' || changePercent === null) {
    return null;
  }

  const negative = trend === 'DOWN';
  const color =
    tone === 'light'
      ? negative
        ? 'text-[#ffb4a8]'
        : 'text-[#a7f3c9]'
      : negative
        ? 'text-danger'
        : 'text-success';

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${color}`}
    >
      <span aria-hidden="true">{negative ? '▼' : '▲'}</span>
      {Math.abs(changePercent).toFixed(1)}%
    </span>
  );
}
