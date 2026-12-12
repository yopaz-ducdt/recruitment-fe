import type { ComponentType, ReactNode, SVGProps } from 'react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { ArrowUpRightIcon } from './AdminIcons';

export type StatTone = 'primary' | 'warning' | 'danger' | 'neutral' | 'info';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone?: StatTone;
  hint?: string;
  to?: string;
  loading?: boolean;
  /** Highlights the card border, e.g. when something needs attention. */
  alert?: boolean;
}

const toneClass: Record<StatTone, string> = {
  primary: 'bg-primary-soft text-primary',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-muted text-ink-strong',
  info: 'bg-[#eaf3ff] text-[#1d6fd8]',
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  hint,
  to,
  loading = false,
  alert = false,
}: StatCardProps) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={`flex size-11 items-center justify-center rounded-panel ${toneClass[tone]}`}>
          <Icon className="size-[22px]" />
        </span>
        {to && (
          <ArrowUpRightIcon className="size-4 text-muted-light transition-colors group-hover:text-primary" />
        )}
      </div>
      <p className="mt-4 text-[13px] font-medium text-muted">{label}</p>
      {loading ? (
        <Skeleton className="mt-1.5 h-8 w-20" />
      ) : (
        <p className="mt-0.5 text-[28px] leading-9 font-bold text-ink-strong tabular-nums">{value}</p>
      )}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );

  const className = `group block rounded-panel border bg-surface p-5 shadow-panel transition-[border-color,box-shadow] ${
    alert ? 'border-danger/40' : 'border-line'
  } ${to ? 'hover:border-primary/40 hover:shadow-panel-hover' : ''}`;

  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
