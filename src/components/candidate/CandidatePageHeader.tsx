import type { ReactNode } from 'react';

interface CandidatePageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Title bar for candidate form pages; matches the header strip of CandidatePanel. */
export function CandidatePageHeader({ title, description, action }: CandidatePageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 rounded-panel border border-line bg-surface px-5 py-4 shadow-panel sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2.5 text-lg font-bold text-ink-strong">
          <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-primary" />
          {title}
        </h1>
        {description && <p className="mt-0.5 pl-4 text-[13px] leading-5 text-muted">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </header>
  );
}
