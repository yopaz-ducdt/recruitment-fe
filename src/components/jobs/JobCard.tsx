import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { CompanyLogo } from './CompanyLogo';
import { HeartIcon, LocationIcon, VerifiedIcon } from './icons';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORKPLACE_TYPE_LABELS,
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

const MAX_SKILLS = 2;

export function JobCard({
  job,
  saved = false,
  onToggleSave,
  matchPercent,
  onOpen,
}: JobCardProps) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const skillNames = job.skills.map((skill) => skill.name);
  const visibleSkills = skillNames.slice(0, MAX_SKILLS);
  const remainingSkills = skillNames.length - visibleSkills.length;

  return (
    <article className="group grid grid-cols-[64px_minmax(0,1fr)] gap-x-3 gap-y-2.5 rounded-[16px] border border-white bg-surface p-3 transition-[background-color,border-color,box-shadow] duration-200 hover:border-primary hover:bg-ai-soft hover:shadow-[0_2px_8px_0_rgba(0,0,0,0.06)] sm:grid-cols-[80px_minmax(0,1fr)] sm:gap-x-4 sm:px-4 sm:py-3.5">
      <Link
        to={`/jobs/${job.id}`}
        className="col-start-1 row-span-2 self-start"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => onOpen?.(job)}
      >
        <CompanyLogo name={job.company.name} logoUrl={job.company.logoUrl} />
      </Link>

      <div className="col-start-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-[14px] font-semibold leading-[22px] text-ink-strong sm:text-[15px] sm:leading-6">
            <Link
              to={`/jobs/${job.id}`}
              onClick={() => onOpen?.(job)}
              className="decoration-primary/40 underline-offset-2 transition-colors group-hover:text-primary hover:text-primary group-hover:underline"
            >
              {job.title}
            </Link>
          </h3>
          <div className="flex shrink-0 items-center gap-1.5">
            {isNewJob(job.publishedAt) && (
              <span className="rounded-full bg-success-soft px-2 py-[3px] text-[11px] font-semibold text-primary">
                Mới
              </span>
            )}
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-muted sm:text-[13px]">
          <span className="max-w-48 truncate">{job.company.name}</span>
          <VerifiedIcon className="size-3.5 shrink-0 text-primary" aria-label="Công ty đã xác thực" />
          {matchPercent !== undefined && (
            <Badge variant="ai" className="shrink-0 whitespace-nowrap text-[11px]">
              ⚡ {matchPercent}% phù hợp
            </Badge>
          )}
        </div>
      </div>

      <div className="col-start-2 flex items-center justify-between gap-x-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-[3px] text-[12px] font-semibold text-primary tabular-nums">
            {salary}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#edeff0] px-2.5 py-[3px] text-[12px] font-medium text-ink-strong">
            <LocationIcon className="size-3.5 shrink-0" />
            {job.location || 'Toàn quốc'}
          </span>
          <span className="hidden items-center rounded-full bg-[#edeff0] px-2.5 py-[3px] text-[12px] font-medium text-ink-strong sm:inline-flex">
            {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
          </span>
          {job.experienceLevel && (
            <span className="hidden items-center rounded-full bg-[#edeff0] px-2.5 py-[3px] text-[12px] font-medium text-ink-strong md:inline-flex">
              {EXPERIENCE_LEVEL_LABELS[job.experienceLevel]}
            </span>
          )}
          {job.workplaceType !== 'ONSITE' && (
            <span className="inline-flex items-center rounded-full bg-[#e8f3ff] px-2.5 py-[3px] text-[12px] font-semibold text-[#0b6bcb]">
              {WORKPLACE_TYPE_LABELS[job.workplaceType]}
            </span>
          )}
          {visibleSkills.map((skill) => (
            <span
              key={skill}
              className="hidden items-center rounded-full bg-[#f4f5f5] px-2.5 py-[3px] text-[12px] font-medium text-ink-strong lg:inline-flex"
            >
              {skill}
            </span>
          ))}
          {remainingSkills > 0 && (
            <span className="hidden text-[12px] font-medium text-muted lg:inline">
              +{remainingSkills}
            </span>
          )}
        </div>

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
