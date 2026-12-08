import { useEffect, type ReactNode } from 'react';
import { CloseIcon } from './icons';

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function FilterDrawer({ open, onClose, title = 'Bộ lọc', children }: FilterDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Đóng bộ lọc"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40 backdrop-blur-xs"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-surface shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <h2 className="text-base font-bold text-ink-strong">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-ink"
          >
            <CloseIcon className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
        <div className="border-t border-line p-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-full rounded-[4px] bg-primary text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Xem kết quả
          </button>
        </div>
      </div>
    </div>
  );
}
