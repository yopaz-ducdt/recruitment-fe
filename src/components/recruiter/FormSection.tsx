import type { ReactNode } from 'react';

interface FormSectionProps {
  step?: number;
  title: string;
  description?: string;
  aside?: ReactNode;
  children: ReactNode;
}

/** Numbered card section for long recruiter forms. */
export function FormSection({ step, title, description, aside, children }: FormSectionProps) {
  return (
    <section className="rounded-panel border border-line bg-surface shadow-panel">
      <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex items-start gap-3">
          {step !== undefined && (
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary tabular-nums">
              {step}
            </span>
          )}
          <div>
            <h2 className="text-[15px] font-semibold text-ink-strong">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] leading-5 text-muted">{description}</p>}
          </div>
        </div>
        {aside}
      </header>
      <div className="px-5 py-5">{children}</div>
    </section>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}

/** Single-choice pill group, used instead of a select when there are few options. */
export function Segmented<T extends string>({ label, options, value, onChange, disabled = false }: SegmentedProps<T>) {
  return (
    <fieldset disabled={disabled} className="grid gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-ink">{label}</legend>
      <div role="radiogroup" className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={`h-9 rounded-control border px-3.5 text-sm font-medium transition-colors disabled:cursor-not-allowed ${
                active
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-line bg-surface text-ink hover:border-primary/40'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
