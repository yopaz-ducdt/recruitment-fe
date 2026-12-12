import { useEffect, useRef, useState } from 'react';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, FilterIcon } from './icons';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  POPULAR_LOCATIONS,
  SALARY_RANGES,
  WORKPLACE_TYPE_LABELS,
} from '@/utils/jobFormat';
import type { JobFiltersApi } from '@/hooks/useJobFilters';
import type { EmploymentType, ExperienceLevel, WorkplaceType } from '@/types/job';

type QuickDimension = 'location' | 'salary' | 'experience' | 'employment' | 'workplace';

const DIMENSIONS: { key: QuickDimension; label: string }[] = [
  { key: 'location', label: 'Địa điểm' },
  { key: 'salary', label: 'Mức lương' },
  { key: 'experience', label: 'Kinh nghiệm' },
  { key: 'employment', label: 'Hình thức' },
  { key: 'workplace', label: 'Chế độ' },
];

const EXPERIENCE_ORDER: ExperienceLevel[] = [
  'NO_EXPERIENCE',
  'JUNIOR',
  'MIDDLE',
  'SENIOR',
  'LEAD',
  'MANAGER',
];
const EMPLOYMENT_ORDER: EmploymentType[] = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERNSHIP',
  'FREELANCE',
];
const WORKPLACE_ORDER: WorkplaceType[] = ['ONSITE', 'HYBRID', 'REMOTE'];

interface QuickOption {
  key: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}

const toOptions = <T extends string | number>(
  items: { value: T; label: string }[],
  current: T | null,
  onChange: (value: T | null) => void,
): QuickOption[] => [
  {
    key: 'all',
    label: 'Tất cả',
    selected: current === null,
    onSelect: () => onChange(null),
  },
  ...items.map((item) => ({
    key: String(item.value),
    label: item.label,
    selected: current === item.value,
    onSelect: () => onChange(current === item.value ? null : item.value),
  })),
];

const buildOptions = (dimension: QuickDimension, api: JobFiltersApi): QuickOption[] => {
  const { filters } = api;
  switch (dimension) {
    case 'location':
      return toOptions(
        POPULAR_LOCATIONS.map((location) => ({ value: location, label: location })),
        filters.location,
        api.setLocation,
      );
    case 'salary':
      return toOptions(SALARY_RANGES, filters.salaryMin, api.setSalaryMin);
    case 'experience':
      return toOptions(
        EXPERIENCE_ORDER.map((value) => ({ value, label: EXPERIENCE_LEVEL_LABELS[value] })),
        filters.experienceLevel,
        api.setExperience,
      );
    case 'employment':
      return toOptions(
        EMPLOYMENT_ORDER.map((value) => ({ value, label: EMPLOYMENT_TYPE_LABELS[value] })),
        filters.employmentType,
        api.setEmployment,
      );
    case 'workplace':
      return toOptions(
        WORKPLACE_ORDER.map((value) => ({ value, label: WORKPLACE_TYPE_LABELS[value] })),
        filters.workplaceType,
        api.setWorkplaceType,
      );
  }
};

function CheckGlyph({ className = 'size-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

interface JobQuickFilterBarProps {
  api: JobFiltersApi;
}

export function JobQuickFilterBar({ api }: JobQuickFilterBarProps) {
  const [dimension, setDimension] = useState<QuickDimension>('location');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const options = buildOptions(dimension, api);
  const activeLabel = DIMENSIONS.find((item) => item.key === dimension)?.label ?? '';

  const scrollOptions = (offset: number) => {
    scrollRef.current?.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <div className="flex items-center gap-2 rounded-panel border border-line bg-surface px-3 py-2.5 shadow-panel">
      <div ref={menuRef} className="relative shrink-0">
        <button
          type="button"
          aria-haspopup="true"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex h-9 items-center gap-2 rounded-[4px] border border-line bg-surface px-3 text-sm text-muted transition-colors hover:border-primary/40 hover:text-ink"
        >
          <FilterIcon className="size-4" />
          Lọc theo:
          <span className="font-semibold text-ink-strong">{activeLabel}</span>
          <ChevronDownIcon
            className={`size-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {menuOpen && (
          <ul className="absolute left-0 top-full z-20 mt-1.5 w-44 overflow-hidden rounded-[6px] border border-line bg-surface py-1 shadow-panel-hover">
            {DIMENSIONS.map((item) => {
              const active = item.key === dimension;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setDimension(item.key);
                      setMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-surface-muted ${
                      active ? 'font-semibold text-primary' : 'text-ink'
                    }`}
                  >
                    {item.label}
                    {active && <CheckGlyph className="size-4" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <button
        type="button"
        aria-label="Cuộn sang trái"
        onClick={() => scrollOptions(-240)}
        className="hidden size-8 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-primary/40 hover:text-primary sm:flex"
      >
        <ChevronLeftIcon className="size-4" />
      </button>

      <div
        ref={scrollRef}
        role="group"
        aria-label={`Lọc theo ${activeLabel}`}
        className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={option.selected}
            onClick={option.onSelect}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors ${
              option.selected
                ? 'border-primary bg-surface text-primary'
                : 'border-line bg-surface text-ink hover:border-primary/50 hover:text-primary'
            }`}
          >
            {option.selected && <CheckGlyph />}
            {option.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        aria-label="Cuộn sang phải"
        onClick={() => scrollOptions(240)}
        className="hidden size-8 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-primary/40 hover:text-primary sm:flex"
      >
        <ChevronRightIcon className="size-4" />
      </button>
    </div>
  );
}
