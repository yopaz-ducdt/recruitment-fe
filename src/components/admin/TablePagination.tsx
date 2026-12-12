import { ChevronLeftIcon, ChevronRightIcon } from '@/components/jobs/icons';

interface TablePaginationProps {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function TablePagination({ page, size, totalElements, totalPages, onChange }: TablePaginationProps) {
  const from = totalElements === 0 ? 0 : page * size + 1;
  const to = Math.min(totalElements, (page + 1) * size);
  const buttonClass =
    'flex size-8 items-center justify-center rounded-control border border-line bg-surface text-ink transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted">
      <p className="tabular-nums">
        Hiển thị <span className="font-semibold text-ink">{from}–{to}</span> trong{' '}
        <span className="font-semibold text-ink">{totalElements}</span>
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={buttonClass}
            onClick={() => onChange(page - 1)}
            disabled={page === 0}
            aria-label="Trang trước"
          >
            <ChevronLeftIcon className="size-4" />
          </button>
          <span className="tabular-nums">
            Trang <span className="font-semibold text-ink">{page + 1}</span>/{totalPages}
          </span>
          <button
            type="button"
            className={buttonClass}
            onClick={() => onChange(page + 1)}
            disabled={page >= totalPages - 1}
            aria-label="Trang sau"
          >
            <ChevronRightIcon className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
