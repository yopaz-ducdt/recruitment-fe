import { ChevronDownIcon, CloseIcon, FilterIcon } from './icons';
import { SORT_LABELS, EMPLOYMENT_TYPE_LABELS, EXPERIENCE_LEVEL_LABELS, WORK_MODE_LABELS, SALARY_RANGES } from '@/utils/jobFormat';
import type { JobFiltersApi } from '@/hooks/useJobFilters';
import type { JobCategoryOption, JobSort } from '@/types/job';

interface JobResultToolbarProps {
  total: number;
  sort: JobSort;
  api: JobFiltersApi;
  categories: JobCategoryOption[];
  onOpenFilters: () => void;
}

interface ActiveChip {
  key: string;
  label: string;
  onRemove: () => void;
}

export function JobResultToolbar({ total, sort, api, categories, onOpenFilters }: JobResultToolbarProps) {
  const { filters } = api;

  const chips: ActiveChip[] = [];
  if (filters.categoryId !== null) {
    const categoryName =
      categories.find((item) => item.id === filters.categoryId)?.name ?? 'Danh mục';
    chips.push({
      key: `category-${filters.categoryId}`,
      label: categoryName,
      onRemove: () => api.toggleCategory(filters.categoryId as number),
    });
  }
  if (filters.location) {
    chips.push({ key: 'location', label: filters.location, onRemove: () => api.setLocation(null) });
  }
  if (filters.salaryMin !== null) {
    chips.push({
      key: 'salary',
      label: SALARY_RANGES.find((item) => item.value === filters.salaryMin)?.label ?? 'Mức lương',
      onRemove: () => api.setSalaryMin(null),
    });
  }
  filters.experienceLevels.forEach((value) => {
    chips.push({
      key: `exp-${value}`,
      label: EXPERIENCE_LEVEL_LABELS[value],
      onRemove: () => api.toggleExperience(value),
    });
  });
  filters.employmentTypes.forEach((value) => {
    chips.push({
      key: `type-${value}`,
      label: EMPLOYMENT_TYPE_LABELS[value],
      onRemove: () => api.toggleEmployment(value),
    });
  });
  filters.workModes.forEach((value) => {
    chips.push({
      key: `mode-${value}`,
      label: WORK_MODE_LABELS[value],
      onRemove: () => api.toggleWorkMode(value),
    });
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Tìm thấy <span className="font-bold text-ink-strong tabular-nums">{total.toLocaleString('vi-VN')}</span> việc làm phù hợp
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenFilters}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-primary/40 hover:text-primary lg:hidden"
          >
            <FilterIcon className="size-4" />
            Bộ lọc
            {api.activeFilterCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                {api.activeFilterCount}
              </span>
            )}
          </button>

          <label className="inline-flex items-center gap-2 text-sm text-muted">
            <span className="hidden sm:inline">Sắp xếp:</span>
            <span className="relative">
              <select
                value={sort}
                onChange={(event) => api.setSort(event.target.value as JobSort)}
                aria-label="Sắp xếp kết quả"
                className="cursor-pointer appearance-none rounded-[4px] border border-line bg-surface py-2 pl-3 pr-8 text-sm font-medium text-ink outline-none focus:border-primary"
              >
                {(Object.keys(SORT_LABELS) as JobSort[]).map((value) => (
                  <option key={value} value={value}>
                    {SORT_LABELS[value]}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            </span>
          </label>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary-soft py-1 pl-3 pr-1.5 text-[13px] font-medium text-primary"
            >
              {chip.label}
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Bỏ lọc ${chip.label}`}
                className="flex size-5 items-center justify-center rounded-full transition-colors hover:bg-primary/15"
              >
                <CloseIcon className="size-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={api.clearAll}
            className="text-[13px] font-semibold text-muted hover:text-danger"
          >
            Xóa tất cả
          </button>
        </div>
      )}
    </div>
  );
}
