import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from './EmptyState';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
  selectedKey?: string | number | null;
  toolbar?: ReactNode;
  footer?: ReactNode;
  /** Expanded content rendered under a row (full width), e.g. error details. */
  renderExpanded?: (row: T) => ReactNode;
}

const SKELETON_ROWS = 5;

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'Không có dữ liệu',
  emptyDescription,
  onRowClick,
  selectedKey = null,
  toolbar,
  footer,
  renderExpanded,
}: DataTableProps<T>) {
  const isEmpty = !loading && !error && (rows?.length ?? 0) === 0;

  return (
    <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-panel">
      {toolbar && <div className="border-b border-line px-4 py-3">{toolbar}</div>}

      {error ? (
        <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <p className="text-sm text-danger">{error}</p>
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              Thử lại
            </Button>
          )}
        </div>
      ) : isEmpty ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-surface-muted/70">
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={`border-b border-line px-4 py-2.5 text-xs font-semibold tracking-wide whitespace-nowrap text-muted uppercase ${column.headerClassName ?? ''}`}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                    <tr key={index} className="border-b border-line last:border-b-0">
                      {columns.map((column) => (
                        <td key={column.key} className="px-4 py-3.5">
                          <Skeleton className="h-4 w-full max-w-40" />
                        </td>
                      ))}
                    </tr>
                  ))
                : rows?.map((row) => {
                    const key = rowKey(row);
                    const selected = key === selectedKey;
                    const expanded = renderExpanded?.(row);
                    return (
                      <RowGroup
                        key={key}
                        columns={columns}
                        row={row}
                        selected={selected}
                        onClick={onRowClick ? () => onRowClick(row) : undefined}
                        expanded={expanded}
                      />
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}

      {footer && !error && !isEmpty && <div className="border-t border-line px-4 py-3">{footer}</div>}
    </div>
  );
}

interface RowGroupProps<T> {
  columns: DataTableColumn<T>[];
  row: T;
  selected: boolean;
  onClick?: () => void;
  expanded?: ReactNode;
}

function RowGroup<T>({ columns, row, selected, onClick, expanded }: RowGroupProps<T>) {
  return (
    <>
      <tr
        onClick={onClick}
        className={`border-b border-line transition-colors last:border-b-0 ${
          onClick ? 'cursor-pointer' : ''
        } ${selected ? 'bg-primary-soft/60' : 'hover:bg-surface-muted/50'}`}
      >
        {columns.map((column) => (
          <td key={column.key} className={`px-4 py-3 align-middle text-ink ${column.className ?? ''}`}>
            {column.cell(row)}
          </td>
        ))}
      </tr>
      {expanded && (
        <tr className="border-b border-line bg-surface-muted/40 last:border-b-0">
          <td colSpan={columns.length} className="px-4 py-3">
            {expanded}
          </td>
        </tr>
      )}
    </>
  );
}
