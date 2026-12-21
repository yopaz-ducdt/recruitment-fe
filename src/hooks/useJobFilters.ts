import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  EmploymentType,
  ExperienceLevel,
  JobSearchFilters,
  JobSort,
  SelectedSkill,
  WorkplaceType,
} from '@/types/job';

const PAGE_SIZE = 12;
const MAX_SKILL_FILTERS = 10;

const EXPERIENCE_VALUES: ExperienceLevel[] = [
  'NO_EXPERIENCE',
  'JUNIOR',
  'MIDDLE',
  'SENIOR',
  'LEAD',
  'MANAGER',
];
const EMPLOYMENT_VALUES: EmploymentType[] = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERNSHIP',
  'FREELANCE',
];
const WORKPLACE_VALUES: WorkplaceType[] = ['ONSITE', 'HYBRID', 'REMOTE'];

const parseEnum = <T extends string>(raw: string | null, allowed: readonly T[]): T | null => {
  if (!raw) return null;
  return allowed.find((value) => value === raw) ?? null;
};

const parseNumber = (raw: string | null): number | null => {
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

const parseSkills = (raw: string | null): SelectedSkill[] => {
  if (!raw) return [];
  return raw
    .split('|')
    .map((part) => {
      const separator = part.indexOf('~');
      if (separator <= 0) return null;
      const skillId = Number(part.slice(0, separator));
      const name = part.slice(separator + 1).trim();
      return Number.isFinite(skillId) && name ? { skillId, name } : null;
    })
    .filter((skill): skill is SelectedSkill => skill !== null)
    .slice(0, MAX_SKILL_FILTERS);
};

const serializeSkills = (skills: SelectedSkill[]): string =>
  skills.map((skill) => `${skill.skillId}~${skill.name}`).join('|');

export interface JobFiltersApi {
  filters: JobSearchFilters;
  /** Keyword and location change together: two separate URL updates would overwrite each other. */
  setSearch: (keyword: string, location: string | null) => void;
  setCategory: (id: number | null) => void;
  setLocation: (location: string | null) => void;
  setSalaryMin: (value: number | null) => void;
  setExperience: (value: ExperienceLevel | null) => void;
  setEmployment: (value: EmploymentType | null) => void;
  setWorkplaceType: (value: WorkplaceType | null) => void;
  addSkill: (skill: SelectedSkill) => void;
  removeSkill: (skillId: number) => void;
  setSort: (sort: JobSort) => void;
  setPage: (page: number) => void;
  clearAll: () => void;
  activeFilterCount: number;
}

export function useJobFilters(): JobFiltersApi {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<JobSearchFilters>(
    () => ({
      keyword: searchParams.get('q') ?? '',
      skills: parseSkills(searchParams.get('skill')),
      location: searchParams.get('location'),
      employmentType: parseEnum(searchParams.get('type'), EMPLOYMENT_VALUES),
      workplaceType: parseEnum(searchParams.get('mode'), WORKPLACE_VALUES),
      experienceLevel: parseEnum(searchParams.get('exp'), EXPERIENCE_VALUES),
      salaryMin: parseNumber(searchParams.get('salaryMin')),
      salaryCurrency: 'VND',
      categoryId: parseNumber(searchParams.get('category')),
      sort: searchParams.get('sort') === 'salary' ? 'SALARY_DESC' : 'NEWEST',
      page: Math.max(parseNumber(searchParams.get('page')) ?? 0, 0),
      size: PAGE_SIZE,
    }),
    [searchParams],
  );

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

  const activeFilterCount =
    (filters.categoryId !== null ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.salaryMin !== null ? 1 : 0) +
    (filters.experienceLevel ? 1 : 0) +
    (filters.employmentType ? 1 : 0) +
    (filters.workplaceType ? 1 : 0) +
    filters.skills.length;

  return {
    filters,
    activeFilterCount,
    setSearch: (keyword, location) => mutate({ q: keyword.trim() || null, location }),
    setCategory: (id) => mutate({ category: id === null ? null : String(id) }),
    setLocation: (location) => mutate({ location }),
    setSalaryMin: (value) => mutate({ salaryMin: value === null ? null : String(value) }),
    setExperience: (value) => mutate({ exp: value }),
    setEmployment: (value) => mutate({ type: value }),
    setWorkplaceType: (value) => mutate({ mode: value }),
    addSkill: (skill) => {
      if (filters.skills.length >= MAX_SKILL_FILTERS) return;
      if (filters.skills.some((item) => item.skillId === skill.skillId)) return;
      mutate({ skill: serializeSkills([...filters.skills, skill]) });
    },
    removeSkill: (skillId) => {
      const next = filters.skills.filter((item) => item.skillId !== skillId);
      mutate({ skill: next.length ? serializeSkills(next) : null });
    },
    setSort: (sort) => mutate({ sort: sort === 'SALARY_DESC' ? 'salary' : null }),
    setPage: (page) => mutate({ page: page > 0 ? String(page) : null }, { keepPage: true }),
    clearAll: () => setSearchParams(new URLSearchParams(), { replace: true }),
  };
}
