export interface StatusTab<T extends string> {
  value: T | null;
  label: string;
  count?: number;
}

interface StatusTabsProps<T extends string> {
  tabs: StatusTab<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  label?: string;
}

export function StatusTabs<T extends string>({
  tabs,
  value,
  onChange,
  label = 'Lọc theo trạng thái',
}: StatusTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value ?? 'all'}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              active
                ? 'border-primary text-primary'
                : 'border-transparent text-muted hover:border-line hover:text-ink'
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={`rounded-full px-1.5 text-[11px] leading-5 tabular-nums ${
                  active ? 'bg-primary-soft text-primary' : 'bg-surface-muted text-muted'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
