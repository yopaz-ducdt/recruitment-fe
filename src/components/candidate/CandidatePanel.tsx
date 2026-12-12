import type { ReactNode } from 'react';

interface CandidatePanelProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}

/** White content card used by every candidate account page: title bar, then the page body. */
export function CandidatePanel({ title, description, action, children }: CandidatePanelProps) {
  return (
    <section className="rounded-panel border border-line bg-surface shadow-panel">
      <header className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2.5 text-lg font-bold text-ink-strong">
            <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-primary" />
            {title}
          </h1>
          {description && <p className="mt-0.5 pl-4 text-[13px] leading-5 text-muted">{description}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}
