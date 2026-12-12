import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CompanyLogo } from '@/components/jobs/CompanyLogo';

interface JobRowCardProps {
  title: string;
  companyName: string;
  logoUrl?: string | null;
  /** Link to the job; omitted when the job is no longer public. */
  to?: string;
  salary?: string;
  tags?: string[];
  badges?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  muted?: boolean;
  /** Called when the title link is followed, e.g. to record a recommendation click. */
  onOpen?: () => void;
  /** Shown on the left instead of the company logo, e.g. a match score ring. */
  leading?: ReactNode;
}

/** TopCV-style job row: logo tile, title and company, salary on the right, tags and actions below. */
export function JobRowCard({
  title,
  companyName,
  logoUrl = null,
  to,
  salary,
  tags = [],
  badges,
  meta,
  actions,
  children,
  muted = false,
  onOpen,
  leading,
}: JobRowCardProps) {
  return (
    <article
      className={`rounded-panel border border-line bg-surface p-4 transition-[border-color,background-color] hover:border-primary/60 hover:bg-primary-soft/30 ${
        muted ? 'opacity-70' : ''
      }`}
    >
      <div className="flex gap-4">
        {leading ?? <CompanyLogo name={companyName} logoUrl={logoUrl} size="sm" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              {to ? (
                <Link to={to} onClick={onOpen} className="line-clamp-2 text-[15px] font-semibold text-ink-strong hover:text-primary">
                  {title}
                </Link>
              ) : (
                <p className="line-clamp-2 text-[15px] font-semibold text-ink-strong">{title}</p>
              )}
              <p className="truncate text-[13px] text-muted">{companyName}</p>
            </div>
            {salary && <span className="shrink-0 text-sm font-semibold text-primary">{salary}</span>}
          </div>
          {(tags.length > 0 || badges) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {badges}
              {tags.map((tag) => (
                <span key={tag} className="rounded-full bg-surface-muted px-2.5 py-1 text-xs text-ink-strong">
                  {tag}
                </span>
              ))}
            </div>
          )}
          {(meta || actions) && (
            <div className="mt-3 flex flex-col gap-2 border-t border-dashed border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 text-xs text-muted">{meta}</div>
              {actions && <div className="flex shrink-0 flex-wrap gap-1.5">{actions}</div>}
            </div>
          )}
        </div>
      </div>
      {children}
    </article>
  );
}
