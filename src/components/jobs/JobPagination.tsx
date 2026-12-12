import { ChevronLeftIcon, ChevronRightIcon } from './icons';

interface JobPaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const MAX_DOTS = 10;

const buildDotRange = (current: number, total: number): number[] => {
  const size = Math.min(total, MAX_DOTS);
  const start = Math.min(Math.max(0, current - Math.floor(size / 2)), total - size);
  return Array.from({ length: size }, (_, index) => start + index);
};

const arrowClass =
  'flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40';

export function JobPagination({ page, totalPages, onChange }: JobPaginationProps) {
  if (totalPages <= 1) return null;

  const dots = buildDotRange(page, totalPages);

  return (
    <nav aria-label="Phân trang" className="flex items-center justify-center gap-4 pt-3">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 0}
        aria-label="Trang trước"
        className={`${arrowClass} border-line bg-surface text-muted hover:border-primary hover:text-primary`}
      >
        <ChevronLeftIcon className="size-4" />
      </button>

      <div className="flex items-center gap-2">
        {dots.map((index) => {
          const active = index === page;
          return (
            <button
              key={index}
              type="button"
              onClick={() => onChange(index)}
              aria-label={`Trang ${index + 1}`}
              aria-current={active ? 'page' : undefined}
              className={`size-2.5 rounded-full transition-colors ${
                active ? 'bg-primary' : 'bg-muted-light hover:bg-muted'
              }`}
            />
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages - 1}
        aria-label="Trang sau"
        className={`${arrowClass} border-primary bg-surface text-primary hover:bg-primary-soft`}
      >
        <ChevronRightIcon className="size-4" />
      </button>
    </nav>
  );
}
