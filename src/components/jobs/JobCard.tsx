import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { CompanyLogo } from './CompanyLogo';
import { HeartIcon, LocationIcon, VerifiedIcon } from './icons';
import {
  WORKPLACE_TYPE_LABELS,
  formatRelativeDate,
  formatSalary,
  isNewJob,
} from '@/utils/jobFormat';
import type { JobSummary } from '@/types/job';

interface JobCardProps {
  job: JobSummary;
  saved?: boolean;
  onToggleSave?: (job: JobSummary) => void;
  /** Match score as a percentage (0–100), shown when the card comes from AI recommendations. */
  matchPercent?: number;
  onOpen?: (job: JobSummary) => void;
}

const CLOSING_SOON_DAYS = 7;
const DAY_MS = 86_400_000;

const isClosingSoon = (expiresAt: string | null): boolean => {
  if (!expiresAt) return false;
  const remaining = new Date(expiresAt).getTime() - Date.now();
  return remaining > 0 && remaining <= CLOSING_SOON_DAYS * DAY_MS;
};

export function JobCard({
  job,
  saved = false,
  onToggleSave,
  matchPercent,
  onOpen,
}: JobCardProps) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const showNew = isNewJob(job.publishedAt);
  const showClosingSoon = isClosingSoon(job.expiresAt);

  return (
    <article className="group flex h-full flex-col rounded-[12px] border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-panel-hover">
      <div className="flex items-start gap-3">
        <Link
          to={`/jobs/${job.id}`}
          className="shrink-0"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => onOpen?.(job)}
        >
          <CompanyLogo name={job.company.name} logoUrl={job.company.logoUrl} size="sm" />
        </Link>

        <div className="min-w-0 flex-1">
          {(showNew || showClosingSoon) && (
            <div className="mb-1 flex flex-wrap gap-1.5">
              {showNew && (
                <span className="rounded-[4px] bg-primary px-1.5 py-px text-[11px] font-bold uppercase text-white">
                  Mới
                </span>
              )}
              {showClosingSoon && (
                <span className="rounded-[4px] bg-warning px-1.5 py-px text-[11px] font-bold uppercase text-white">
                  Gấp
                </span>
              )}
            </div>
          )}
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-6 text-ink-strong">
            <Link
              to={`/jobs/${job.id}`}
              onClick={() => onOpen?.(job)}
              className="transition-colors hover:text-primary"
            >
              {job.title}
            </Link>
          </h3>
          <div className="mt-0.5 flex items-center gap-1 text-[13px] text-muted">
            <span className="truncate">{job.company.name}</span>
            <VerifiedIcon className="size-3.5 shrink-0 text-primary" aria-label="Công ty đã xác thực" />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-[3px] text-[12px] font-semibold text-primary tabular-nums">
          {salary}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-[3px] text-[12px] font-medium text-ink-strong">
          <LocationIcon className="size-3.5 shrink-0" />
          {job.location || 'Toàn quốc'}
        </span>
        {job.workplaceType !== 'ONSITE' && (
          <span className="inline-flex items-center rounded-full bg-[#e8f3ff] px-2.5 py-[3px] text-[12px] font-semibold text-[#0b6bcb]">
            {WORKPLACE_TYPE_LABELS[job.workplaceType]}
          </span>
        )}
      </div>

      {matchPercent !== undefined && (
        <Badge variant="ai" className="mt-2 w-fit whitespace-nowrap text-[11px]">
          ⚡ {matchPercent}% phù hợp
        </Badge>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-3 text-[12px] text-muted">
        <span>{formatRelativeDate(job.publishedAt)}</span>
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(job)}
            aria-pressed={saved}
            aria-label={saved ? 'Bỏ lưu việc làm' : 'Lưu việc làm'}
            className={`flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
              saved
                ? 'border-primary bg-primary text-white'
                : 'border-primary text-primary hover:bg-primary-soft'
            }`}
          >
            <HeartIcon className="size-4" filled={saved} />
          </button>
        )}
      </div>
    </article>
  );
}
