import { ChevronLeftIcon, ChevronRightIcon } from './icons';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const buildPageList = (current: number, total: number): (number | 'ellipsis')[] => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index);
  }
  const pages: (number | 'ellipsis')[] = [0];
  const start = Math.max(1, current - 1);
  const end = Math.min(total - 2, current + 1);

  if (start > 1) pages.push('ellipsis');
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total - 2) pages.push('ellipsis');
  pages.push(total - 1);
  return pages;
};

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const items = buildPageList(page, totalPages);

  return (
    <nav aria-label="Phân trang" className="flex items-center justify-center gap-1.5 pt-2">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 0}
        aria-label="Trang trước"
        className="flex size-9 items-center justify-center rounded-[4px] border border-line bg-surface text-ink transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink"
      >
        <ChevronLeftIcon className="size-4" />
      </button>

      {items.map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="px-1 text-sm text-muted">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? 'page' : undefined}
            className={`flex size-9 items-center justify-center rounded-[4px] border text-sm font-semibold tabular-nums transition-colors ${
              item === page
                ? 'border-primary bg-primary text-white'
                : 'border-line bg-surface text-ink hover:border-primary hover:text-primary'
            }`}
          >
            {item + 1}
          </button>
        ),
      )}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages - 1}
        aria-label="Trang sau"
        className="flex size-9 items-center justify-center rounded-[4px] border border-line bg-surface text-ink transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink"
      >
        <ChevronRightIcon className="size-4" />
      </button>
    </nav>
  );
}
