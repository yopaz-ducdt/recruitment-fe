export interface BarListItem {
  key: string;
  label: string;
  value: number;
  /** Tailwind background class for the bar, e.g. `bg-primary`. */
  barClass: string;
}

interface BarListProps {
  items: BarListItem[];
  emptyLabel?: string;
}

/** Horizontal bars with labels and values, in the style of Tremor's BarList. */
export function BarList({ items, emptyLabel = 'Chưa có dữ liệu' }: BarListProps) {
  const max = Math.max(0, ...items.map((item) => item.value));
  const total = items.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return <p className="py-6 text-center text-sm text-muted">{emptyLabel}</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const width = max === 0 ? 0 : Math.max((item.value / max) * 100, item.value > 0 ? 3 : 0);
        const share = total === 0 ? 0 : Math.round((item.value / total) * 100);
        return (
          <li key={item.key}>
            <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
              <span className="truncate text-ink">{item.label}</span>
              <span className="shrink-0 tabular-nums text-muted">
                <span className="font-semibold text-ink-strong">{item.value}</span> · {share}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
              <div className={`h-full rounded-full ${item.barClass}`} style={{ width: `${width}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
