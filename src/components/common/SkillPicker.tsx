import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { SelectedSkill } from '@/types/job';
import { CloseIcon, SearchIcon } from '@/components/jobs/icons';

interface SkillPickerProps {
  selected: SelectedSkill[];
  onChange: (next: SelectedSkill[]) => void;
  max?: number;
  label?: string;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
}

const MAX_SUGGESTIONS = 8;

export function SkillPicker({
  selected,
  onChange,
  max = 20,
  label = 'Kỹ năng',
  hint,
  placeholder = 'Tìm kỹ năng, ví dụ React, Java...',
  disabled = false,
}: SkillPickerProps) {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const atLimit = selected.length >= max;

  const suggestionsQuery = useQuery({
    queryKey: foundationKeys.skillSearch(debounced),
    queryFn: () => foundationApi.getSkills(debounced, MAX_SUGGESTIONS),
    enabled: open && !atLimit && !disabled,
    staleTime: 5 * 60 * 1000,
  });

  const suggestions = (suggestionsQuery.data ?? []).filter(
    (skill) => !selected.some((item) => item.skillId === skill.id),
  );

  const addSkill = (skill: SelectedSkill) => {
    if (atLimit || selected.some((item) => item.skillId === skill.skillId)) return;
    onChange([...selected, skill]);
    setQuery('');
    setDebounced('');
    setOpen(false);
  };

  const removeSkill = (skillId: number) => {
    onChange(selected.filter((skill) => skill.skillId !== skillId));
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      const first = suggestions[0];
      if (first) {
        addSkill({ skillId: first.id, name: first.name });
      }
    }
  };

  return (
    <div ref={containerRef}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          {label}
        </label>
        <span className="text-[11px] text-muted tabular-nums">
          {selected.length}/{max}
        </span>
      </div>

      {selected.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selected.map((skill) => (
            <span
              key={skill.skillId}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary-soft py-1 pl-3 pr-1.5 text-[12px] font-semibold text-primary"
            >
              {skill.name}
              <button
                type="button"
                onClick={() => removeSkill(skill.skillId)}
                disabled={disabled}
                aria-label={`Bỏ kỹ năng ${skill.name}`}
                className="flex size-4 items-center justify-center rounded-full transition-colors hover:bg-primary/15 disabled:opacity-50"
              >
                <CloseIcon className="size-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative mt-2">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
          <SearchIcon className="size-4" />
        </span>
        <input
          id={inputId}
          type="text"
          value={query}
          disabled={disabled || atLimit}
          placeholder={atLimit ? `Đã chọn tối đa ${max} kỹ năng` : placeholder}
          autoComplete="off"
          className="h-10 w-full rounded-control border border-line bg-surface pl-9 pr-3.5 text-sm text-ink shadow-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted"
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleInputKeyDown}
        />

        {open && !atLimit && !disabled && (
          <ul className="absolute left-0 top-full z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-panel border border-line bg-surface py-1 shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            {suggestionsQuery.isPending ? (
              <li className="px-3.5 py-2 text-[13px] text-muted">Đang tìm kỹ năng...</li>
            ) : suggestions.length === 0 ? (
              <li className="px-3.5 py-2 text-[13px] text-muted">
                Không tìm thấy kỹ năng phù hợp.
              </li>
            ) : (
              suggestions.map((skill) => (
                <li key={skill.id}>
                  <button
                    type="button"
                    onClick={() => addSkill({ skillId: skill.id, name: skill.name })}
                    className="flex w-full items-baseline justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-primary-soft"
                  >
                    <span className="text-sm font-medium text-ink">{skill.name}</span>
                    {skill.category && (
                      <span className="shrink-0 text-[11px] text-muted">{skill.category}</span>
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
