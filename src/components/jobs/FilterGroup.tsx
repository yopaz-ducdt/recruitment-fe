import type { ReactNode } from 'react';
import { ChevronDownIcon } from './icons';

interface FilterGroupProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function FilterGroup({ title, children, defaultOpen = true }: FilterGroupProps) {
  return (
    <details open={defaultOpen} className="group border-b border-line last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-sm font-semibold text-ink-strong marker:content-none [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDownIcon className="size-4 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

interface CheckboxOptionProps {
  label: string;
  checked: boolean;
  count?: number;
  onChange: () => void;
}

export function CheckboxOption({ label, checked, count, onChange }: CheckboxOptionProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-sm text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-4 shrink-0 cursor-pointer rounded-[3px] accent-primary"
      />
      <span className="flex-1">{label}</span>
      {count !== undefined && (
        <span className="text-[12px] text-muted tabular-nums">({count})</span>
      )}
    </label>
  );
}

interface RadioOptionProps {
  label: string;
  checked: boolean;
  count?: number;
  onChange: () => void;
}

export function RadioOption({ label, checked, count, onChange }: RadioOptionProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-sm text-ink">
      <input
        type="radio"
        checked={checked}
        onChange={onChange}
        className="size-4 shrink-0 cursor-pointer accent-primary"
      />
      <span className="flex-1">{label}</span>
      {count !== undefined && (
        <span className="text-[12px] text-muted tabular-nums">({count})</span>
      )}
    </label>
  );
}
