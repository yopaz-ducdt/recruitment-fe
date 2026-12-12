import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { SkillPicker } from '@/components/common/SkillPicker';
import { FilterGroup, RadioOption } from './FilterGroup';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  SALARY_RANGES,
  WORKPLACE_TYPE_LABELS,
} from '@/utils/jobFormat';
import type { JobFiltersApi } from '@/hooks/useJobFilters';
import type { CategoryTreeNode } from '@/types/foundation';

interface JobFilterSidebarProps {
  api: JobFiltersApi;
  categories: CategoryTreeNode[];
  isLoading: boolean;
}

const EMPLOYMENT_ORDER = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE'] as const;
const EXPERIENCE_ORDER = ['NO_EXPERIENCE', 'JUNIOR', 'MIDDLE', 'SENIOR', 'LEAD', 'MANAGER'] as const;
const WORKPLACE_ORDER = ['ONSITE', 'HYBRID', 'REMOTE'] as const;

export function JobFilterSidebar({ api, categories, isLoading }: JobFilterSidebarProps) {
  const { filters } = api;

  return (
    <Card padding="none">
      <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
        <h2 className="text-base font-bold text-ink-strong">Lọc nâng cao</h2>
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
            <>
              <RadioOption
                label="Tất cả danh mục"
                checked={filters.categoryId === null}
                onChange={() => api.setCategory(null)}
              />
              {categories.map((category) => (
                <RadioOption
                  key={category.id}
                  label={category.name}
                  checked={filters.categoryId === category.id}
                  onChange={() =>
                    api.setCategory(filters.categoryId === category.id ? null : category.id)
                  }
                />
              ))}
            </>
          )}
        </FilterGroup>

        <FilterGroup title="Kỹ năng">
          <SkillPicker
            selected={filters.skills}
            onChange={(next) => {
              const added = next.find(
                (skill) => !filters.skills.some((item) => item.skillId === skill.skillId),
              );
              if (added) {
                api.addSkill(added);
                return;
              }
              const removed = filters.skills.find(
                (skill) => !next.some((item) => item.skillId === skill.skillId),
              );
              if (removed) api.removeSkill(removed.skillId);
            }}
            max={10}
            label="Kỹ năng yêu cầu"
            hint="Chọn tối đa 10 kỹ năng."
            placeholder="Tìm kỹ năng..."
          />
        </FilterGroup>

        <FilterGroup title="Mức lương">
          <RadioOption
            label="Tất cả mức lương"
            checked={filters.salaryMin === null}
            onChange={() => api.setSalaryMin(null)}
          />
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
          <RadioOption
            label="Tất cả kinh nghiệm"
            checked={filters.experienceLevel === null}
            onChange={() => api.setExperience(null)}
          />
          {EXPERIENCE_ORDER.map((value) => (
            <RadioOption
              key={value}
              label={EXPERIENCE_LEVEL_LABELS[value]}
              checked={filters.experienceLevel === value}
              onChange={() =>
                api.setExperience(filters.experienceLevel === value ? null : value)
              }
            />
          ))}
        </FilterGroup>

        <FilterGroup title="Hình thức làm việc">
          <RadioOption
            label="Tất cả hình thức"
            checked={filters.employmentType === null}
            onChange={() => api.setEmployment(null)}
          />
          {EMPLOYMENT_ORDER.map((value) => (
            <RadioOption
              key={value}
              label={EMPLOYMENT_TYPE_LABELS[value]}
              checked={filters.employmentType === value}
              onChange={() =>
                api.setEmployment(filters.employmentType === value ? null : value)
              }
            />
          ))}
        </FilterGroup>

        <FilterGroup title="Chế độ làm việc" defaultOpen={false}>
          <RadioOption
            label="Tất cả chế độ"
            checked={filters.workplaceType === null}
            onChange={() => api.setWorkplaceType(null)}
          />
          {WORKPLACE_ORDER.map((value) => (
            <RadioOption
              key={value}
              label={WORKPLACE_TYPE_LABELS[value]}
              checked={filters.workplaceType === value}
              onChange={() =>
                api.setWorkplaceType(filters.workplaceType === value ? null : value)
              }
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
