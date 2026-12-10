import type { ReactNode } from 'react';

interface CandidatePageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function CandidatePageHeader({ title, description, action }: CandidatePageHeaderProps) {
  return (
    <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-[22px] font-bold leading-8 text-ink-strong sm:text-[26px]">{title}</h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{description}</p>
        )}
      </div>
      {action}
    </header>
  );
}
