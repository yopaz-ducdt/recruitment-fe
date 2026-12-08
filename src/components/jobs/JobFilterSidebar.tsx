import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { CheckboxOption, FilterGroup, RadioOption } from './FilterGroup';
import { SALARY_RANGES, EMPLOYMENT_TYPE_LABELS, EXPERIENCE_LEVEL_LABELS, WORK_MODE_LABELS } from '@/utils/jobFormat';
import type { JobFiltersApi } from '@/hooks/useJobFilters';
import type { JobFilterOptions } from '@/types/job';

interface JobFilterSidebarProps {
  api: JobFiltersApi;
  options: JobFilterOptions | undefined;
  isLoading: boolean;
}

const EMPLOYMENT_ORDER = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE'] as const;
const EXPERIENCE_ORDER = ['INTERN', 'FRESHER', 'JUNIOR', 'MIDDLE', 'SENIOR', 'LEAD'] as const;
const WORK_MODE_ORDER = ['ONSITE', 'HYBRID', 'REMOTE'] as const;

export function JobFilterSidebar({ api, options, isLoading }: JobFilterSidebarProps) {
  const { filters } = api;

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
        <h2 className="text-base font-bold text-ink-strong">Lọc việc làm</h2>
        {api.activeFilterCount > 0 && (
          <button
            type="button"
            onClick={api.clearAll}
            className="text-xs font-semibold text-primary hover:text-primary-strong"
          >
            Xóa lọc ({api.activeFilterCount})
          </button>
        )}
      </div>

      <div className="px-4">
        <FilterGroup title="Theo danh mục nghề">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : (
            (options?.categories ?? []).map((category) => (
              <CheckboxOption
                key={category.id}
                label={category.name}
                count={category.count}
                checked={filters.categoryId === category.id}
                onChange={() => api.toggleCategory(category.id)}
              />
            ))
          )}
        </FilterGroup>

        <FilterGroup title="Mức lương">
          {SALARY_RANGES.map((range) => (
            <RadioOption
              key={range.value}
              label={range.label}
              checked={filters.salaryMin === range.value}
              onChange={() =>
                api.setSalaryMin(filters.salaryMin === range.value ? null : range.value)
              }
            />
          ))}
        </FilterGroup>

        <FilterGroup title="Kinh nghiệm">
          {EXPERIENCE_ORDER.map((value) => (
            <CheckboxOption
              key={value}
              label={EXPERIENCE_LEVEL_LABELS[value]}
              checked={filters.experienceLevels.includes(value)}
              onChange={() => api.toggleExperience(value)}
            />
          ))}
        </FilterGroup>

        <FilterGroup title="Hình thức làm việc">
          {EMPLOYMENT_ORDER.map((value) => (
            <CheckboxOption
              key={value}
              label={EMPLOYMENT_TYPE_LABELS[value]}
              checked={filters.employmentTypes.includes(value)}
              onChange={() => api.toggleEmployment(value)}
            />
          ))}
        </FilterGroup>

        <FilterGroup title="Chế độ làm việc" defaultOpen={false}>
          {WORK_MODE_ORDER.map((value) => (
            <CheckboxOption
              key={value}
              label={WORK_MODE_LABELS[value]}
              checked={filters.workModes.includes(value)}
              onChange={() => api.toggleWorkMode(value)}
            />
          ))}
        </FilterGroup>
      </div>

      {api.activeFilterCount > 0 && (
        <div className="border-t border-line p-3">
          <Button variant="outline" size="sm" className="w-full" onClick={api.clearAll}>
            Xóa tất cả bộ lọc
          </Button>
        </div>
      )}
    </Card>
  );
}
