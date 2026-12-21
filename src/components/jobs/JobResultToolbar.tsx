import { CloseIcon } from './icons';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  SALARY_RANGES,
  WORKPLACE_TYPE_LABELS,
} from '@/utils/jobFormat';
import type { JobFiltersApi } from '@/hooks/useJobFilters';
import type { CategoryTreeNode } from '@/types/foundation';
import type { JobSort } from '@/types/job';

interface JobResultToolbarProps {
  total: number;
  api: JobFiltersApi;
  categories: CategoryTreeNode[];
}

interface ActiveChip {
  key: string;
  label: string;
  onRemove: () => void;
}

const findCategoryName = (nodes: CategoryTreeNode[], id: number): string | null => {
  for (const node of nodes) {
    if (node.id === id) return node.name;
    const childName = findCategoryName(node.children, id);
    if (childName) return childName;
  }
  return null;
};

export function JobResultToolbar({
  total,
  api,
  categories,
}: JobResultToolbarProps) {
  const { filters } = api;

  const chips: ActiveChip[] = [];
  if (filters.categoryId !== null) {
    chips.push({
      key: `category-${filters.categoryId}`,
      label: findCategoryName(categories, filters.categoryId) ?? 'Danh mục',
      onRemove: () => api.setCategory(null),
    });
  }
  filters.skills.forEach((skill) => {
    chips.push({
      key: `skill-${skill.skillId}`,
      label: skill.name,
      onRemove: () => api.removeSkill(skill.skillId),
    });
  });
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
  if (filters.experienceLevel) {
    chips.push({
      key: `exp-${filters.experienceLevel}`,
      label: EXPERIENCE_LEVEL_LABELS[filters.experienceLevel],
      onRemove: () => api.setExperience(null),
    });
  }
  if (filters.employmentType) {
    chips.push({
      key: `type-${filters.employmentType}`,
      label: EMPLOYMENT_TYPE_LABELS[filters.employmentType],
      onRemove: () => api.setEmployment(null),
    });
  }
  if (filters.workplaceType) {
    chips.push({
      key: `mode-${filters.workplaceType}`,
      label: WORKPLACE_TYPE_LABELS[filters.workplaceType],
      onRemove: () => api.setWorkplaceType(null),
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Tìm thấy{' '}
          <span className="font-bold text-ink-strong tabular-nums">
            {total.toLocaleString('vi-VN')}
          </span>{' '}
          việc làm phù hợp
        </p>

        <div className="flex items-center gap-2">
          <select
            aria-label="Sắp xếp"
            value={filters.sort}
            onChange={(event) => api.setSort(event.target.value as JobSort)}
            className="rounded-[4px] border border-line bg-surface px-3 py-2 text-sm font-medium text-ink"
          >
            <option value="NEWEST">Mới nhất</option>
            <option value="SALARY_DESC">Lương cao nhất (VND)</option>
          </select>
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
