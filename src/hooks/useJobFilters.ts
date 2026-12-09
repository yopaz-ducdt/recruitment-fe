import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  EmploymentType,
  ExperienceLevel,
  JobSearchFilters,
  JobSort,
  WorkMode,
} from '@/types/job';

const PAGE_SIZE = 10;

const EXPERIENCE_VALUES: ExperienceLevel[] = [
  'INTERN',
  'FRESHER',
  'JUNIOR',
  'MIDDLE',
  'SENIOR',
  'LEAD',
];
const EMPLOYMENT_VALUES: EmploymentType[] = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERNSHIP',
  'FREELANCE',
];
const WORK_MODE_VALUES: WorkMode[] = ['ONSITE', 'HYBRID', 'REMOTE'];
const SORT_VALUES: JobSort[] = ['RELEVANT', 'RECENT', 'SALARY_DESC'];

const parseEnumList = <T extends string>(raw: string | null, allowed: T[]): T[] => {
  if (!raw) return [];
  const values = raw.split(',');
  return allowed.filter((value) => values.includes(value));
};

const parseNumber = (raw: string | null): number | null => {
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

export interface JobFiltersApi {
  filters: JobSearchFilters;
  setKeyword: (keyword: string) => void;
  toggleCategory: (id: number) => void;
  setLocation: (location: string | null) => void;
  setSalaryMin: (value: number | null) => void;
  toggleExperience: (value: ExperienceLevel) => void;
  toggleEmployment: (value: EmploymentType) => void;
  toggleWorkMode: (value: WorkMode) => void;
  setSort: (sort: JobSort) => void;
  setPage: (page: number) => void;
  clearAll: () => void;
  activeFilterCount: number;
}

export function useJobFilters(): JobFiltersApi {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<JobSearchFilters>(() => {
    const rawSort = searchParams.get('sort') as JobSort | null;
    return {
      keyword: searchParams.get('q') ?? '',
      categoryId: parseNumber(searchParams.get('category')),
      location: searchParams.get('location'),
      salaryMin: parseNumber(searchParams.get('salaryMin')),
      experienceLevels: parseEnumList(searchParams.get('exp'), EXPERIENCE_VALUES),
      employmentTypes: parseEnumList(searchParams.get('type'), EMPLOYMENT_VALUES),
      workModes: parseEnumList(searchParams.get('mode'), WORK_MODE_VALUES),
      sort: rawSort && SORT_VALUES.includes(rawSort) ? rawSort : 'RELEVANT',
      page: Math.max(parseNumber(searchParams.get('page')) ?? 0, 0),
      size: PAGE_SIZE,
    };
  }, [searchParams]);

  const mutate = useCallback(
    (changes: Record<string, string | null>, options?: { keepPage?: boolean }) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(changes)) {
            if (value === null || value === '') {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }
          if (!options?.keepPage) {
            next.delete('page');
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const toggleInList = useCallback(
    (key: string, current: string[], value: string) => {
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      mutate({ [key]: next.length ? next.join(',') : null });
    },
    [mutate],
  );

  const activeFilterCount =
    (filters.categoryId !== null ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.salaryMin !== null ? 1 : 0) +
    filters.experienceLevels.length +
    filters.employmentTypes.length +
    filters.workModes.length;

  return {
    filters,
    activeFilterCount,
    setKeyword: (keyword) => mutate({ q: keyword.trim() || null }),
    toggleCategory: (id) =>
      mutate({ category: filters.categoryId === id ? null : String(id) }),
    setLocation: (location) => mutate({ location }),
    setSalaryMin: (value) => mutate({ salaryMin: value === null ? null : String(value) }),
    toggleExperience: (value) =>
      toggleInList('exp', filters.experienceLevels, value),
    toggleEmployment: (value) =>
      toggleInList('type', filters.employmentTypes, value),
    toggleWorkMode: (value) => toggleInList('mode', filters.workModes, value),
    setSort: (sort) => mutate({ sort: sort === 'RELEVANT' ? null : sort }),
    setPage: (page) =>
      mutate({ page: page > 0 ? String(page) : null }, { keepPage: true }),
    clearAll: () => setSearchParams(new URLSearchParams(), { replace: true }),
  };
}
