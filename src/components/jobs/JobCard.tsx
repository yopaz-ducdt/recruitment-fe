import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { CompanyLogo } from './CompanyLogo';
import { FlameIcon, HeartIcon, LocationIcon, VerifiedIcon } from './icons';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORK_MODE_LABELS,
  formatSalary,
  isNewJob,
} from '@/utils/jobFormat';
import type { JobSummary } from '@/types/job';

interface JobCardProps {
  job: JobSummary;
  saved?: boolean;
  onToggleSave?: (job: JobSummary) => void;
}

const MAX_SKILLS = 2;

export function JobCard({ job, saved = false, onToggleSave }: JobCardProps) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.currency);
  const visibleSkills = job.skills.slice(0, MAX_SKILLS);
  const remainingSkills = job.skills.length - visibleSkills.length;

  return (
    <article className="group grid grid-cols-[64px_minmax(0,1fr)] gap-x-3 gap-y-2.5 rounded-[16px] border border-white bg-surface p-3 transition-[background-color,border-color,box-shadow] duration-200 hover:border-primary hover:bg-ai-soft hover:shadow-[0_2px_8px_0_rgba(0,0,0,0.06)] sm:grid-cols-[80px_minmax(0,1fr)] sm:gap-x-4 sm:px-4 sm:py-3.5">
      <Link to={`/jobs/${job.id}`} className="col-start-1 row-span-2 self-start" tabIndex={-1} aria-hidden="true">
        <CompanyLogo name={job.company.name} logoUrl={job.company.logoUrl} />
      </Link>

      <div className="col-start-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-[14px] font-semibold leading-[22px] text-ink-strong sm:text-[15px] sm:leading-6">
            <Link
              to={`/jobs/${job.id}`}
              className="decoration-primary/40 underline-offset-2 transition-colors group-hover:text-primary hover:text-primary group-hover:underline"
            >
              {job.title}
            </Link>
          </h3>
          <div className="flex shrink-0 items-center gap-1.5">
            {job.isHot && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-danger-soft px-2 py-[3px] text-[11px] font-semibold text-danger">
                <FlameIcon className="size-3.5" />
                Tuyển gấp
              </span>
            )}
            {isNewJob(job.publishedAt) && !job.isHot && (
              <span className="rounded-full bg-success-soft px-2 py-[3px] text-[11px] font-semibold text-primary">
                Mới
              </span>
            )}
          </div>
        </div>

        <div className="mt-1 flex items-center gap-1.5 text-[12px] font-medium text-muted sm:text-[13px]">
          <span className="truncate">{job.company.name}</span>
          {job.company.isVerified && (
            <VerifiedIcon className="size-3.5 shrink-0 text-primary" aria-label="Đã xác thực" />
          )}
          {job.matchScore !== undefined && job.matchScore >= 60 && (
            <Badge variant="ai" className="ml-1 shrink-0 whitespace-nowrap text-[11px]">
              ⚡ {job.matchScore}% phù hợp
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
            {job.location}
          </span>
          <span className="hidden items-center rounded-full bg-[#edeff0] px-2.5 py-[3px] text-[12px] font-medium text-ink-strong sm:inline-flex">
            {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
          </span>
          <span className="hidden items-center rounded-full bg-[#edeff0] px-2.5 py-[3px] text-[12px] font-medium text-ink-strong md:inline-flex">
            {EXPERIENCE_LEVEL_LABELS[job.experienceLevel]}
          </span>
          {job.workMode !== 'ONSITE' && (
            <span className="inline-flex items-center rounded-full bg-[#e8f3ff] px-2.5 py-[3px] text-[12px] font-semibold text-[#0b6bcb]">
              {WORK_MODE_LABELS[job.workMode]}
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
            <span className="hidden text-[12px] font-medium text-muted lg:inline">+{remainingSkills}</span>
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
