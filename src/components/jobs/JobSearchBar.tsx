import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ChevronDownIcon, LocationIcon, SearchIcon } from './icons';

interface JobSearchBarProps {
  keyword: string;
  location: string | null;
  locations: string[];
  onSubmit: (keyword: string, location: string | null) => void;
}

export function JobSearchBar({ keyword, location, locations, onSubmit }: JobSearchBarProps) {
  const [draftKeyword, setDraftKeyword] = useState(keyword);
  const [draftLocation, setDraftLocation] = useState(location ?? '');
  const [openLocation, setOpenLocation] = useState(false);
  const locationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openLocation) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (locationRef.current && !locationRef.current.contains(event.target as Node)) {
        setOpenLocation(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenLocation(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openLocation]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(draftKeyword, draftLocation || null);
  };

  const pickLocation = (value: string) => {
    setDraftLocation(value);
    setOpenLocation(false);
    onSubmit(draftKeyword, value || null);
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-2 rounded-[24px] bg-surface p-2 shadow-[0_10px_40px_rgba(0,0,0,0.08)] sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:p-0 sm:pl-2"
    >
      <div className="flex h-11 flex-1 items-center gap-2 px-2.5">
        <SearchIcon className="size-4 shrink-0 text-muted" />
        <input
          type="search"
          value={draftKeyword}
          onChange={(event) => setDraftKeyword(event.target.value)}
          placeholder="Vị trí tuyển dụng, tên công ty..."
          aria-label="Vị trí tuyển dụng, tên công ty"
          className="h-full w-full border-none bg-transparent text-sm text-ink outline-none focus-visible:outline-hidden! placeholder:text-muted"
        />
      </div>

      <span
        aria-hidden="true"
        className="hidden h-6 w-px shrink-0 bg-[linear-gradient(0deg,#fff,#dadada_50.45%,#fff)] sm:block"
      />

      <div ref={locationRef} className="relative">
        <button
          type="button"
          onClick={() => setOpenLocation((open) => !open)}
          aria-haspopup="listbox"
          aria-expanded={openLocation}
          className="flex h-11 w-full items-center gap-2 rounded-[34px] px-3 text-left transition-colors hover:bg-surface-muted sm:w-56"
        >
          <LocationIcon className="size-4 shrink-0 text-muted" />
          <span
            className={`flex-1 truncate text-sm ${draftLocation ? 'font-medium text-ink-strong' : 'text-muted'}`}
          >
            {draftLocation || 'Tất cả địa điểm'}
          </span>
          <ChevronDownIcon
            className={`size-3.5 shrink-0 text-muted transition-transform ${openLocation ? 'rotate-180' : ''}`}
          />
        </button>

        {openLocation && (
          <ul
            role="listbox"
            aria-label="Chọn địa điểm"
            className="absolute left-0 top-full z-30 mt-1.5 max-h-64 w-full overflow-auto rounded-[10px] border border-line bg-surface py-1 shadow-[0_4px_16px_rgba(0,0,0,0.1)] sm:w-56"
          >
            <li>
              <button
                type="button"
                role="option"
                aria-selected={draftLocation === ''}
                onClick={() => pickLocation('')}
                className={`flex w-full items-center px-3.5 py-2 text-left text-sm transition-colors hover:bg-primary-soft ${
                  draftLocation === '' ? 'font-semibold text-primary' : 'text-ink'
                }`}
              >
                Tất cả địa điểm
              </button>
            </li>
            {locations.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  role="option"
                  aria-selected={draftLocation === item}
                  onClick={() => pickLocation(item)}
                  className={`flex w-full items-center px-3.5 py-2 text-left text-sm transition-colors hover:bg-primary-soft ${
                    draftLocation === item ? 'font-semibold text-primary' : 'text-ink'
                  }`}
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button
        type="submit"
        size="md"
        className="my-0 h-11 shrink-0 rounded-full px-5 sm:my-1 sm:mr-1"
      >
        <SearchIcon className="size-4" />
        Tìm kiếm
      </Button>
    </form>
  );
}
