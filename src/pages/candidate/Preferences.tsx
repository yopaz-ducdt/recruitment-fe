import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { CandidatePageHeader } from '@/components/candidate/CandidatePageHeader';
import { CandidateSidebarCard } from '@/components/candidate/CandidateSidebarCard';
import { candidateApi, candidateKeys } from '@/services/candidateApi';
import type {
  CandidatePreferenceResponse,
  EmploymentType,
  RemotePreference,
  UpdateCandidatePreferenceRequest,
} from '@/types/candidate';
import { EMPLOYMENT_TYPE_LABELS, SALARY_RANGES } from '@/utils/jobFormat';

const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = (
  ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE'] as const
).map((value) => ({ value, label: EMPLOYMENT_TYPE_LABELS[value] }));

const REMOTE_OPTIONS: { value: RemotePreference; label: string }[] = [
  { value: 'ANY', label: 'Không yêu cầu' },
  { value: 'ONSITE', label: 'Tại văn phòng' },
  { value: 'HYBRID', label: 'Kết hợp (Hybrid)' },
  { value: 'REMOTE', label: 'Từ xa (Remote)' },
];

/** Backend allows at most 10 locations of up to 100 characters each. */
const MAX_LOCATIONS = 10;
const MAX_LOCATION_LENGTH = 100;
const POPULAR_LOCATIONS = [
  'Hà Nội',
  'TP. Hồ Chí Minh',
  'Đà Nẵng',
  'Hải Phòng',
  'Cần Thơ',
  'Bình Dương',
];

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-panel border border-line bg-surface p-5 shadow-panel sm:p-6">
      <div className="border-b border-line pb-3">
        <h2 className="text-base font-bold text-ink-strong">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-muted">{description}</p>}
      </div>
      <div className="pt-4">{children}</div>
    </section>
  );
}

function LocationInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const addLocation = (raw?: string) => {
    const trimmed = (raw ?? draft).trim();
    if (!trimmed || value.includes(trimmed) || value.length >= MAX_LOCATIONS) return;
    onChange([...value, trimmed]);
    setDraft('');
  };

  const suggestions = POPULAR_LOCATIONS.filter((item) => !value.includes(item));

  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">Nơi làm việc mong muốn</legend>

      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {value.map((location) => (
            <span
              key={location}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary-soft py-1 pl-3 pr-2 text-xs font-semibold text-primary"
            >
              {location}
              <button
                type="button"
                aria-label={`Xoá ${location}`}
                onClick={() => onChange(value.filter((item) => item !== location))}
                className="rounded-full px-1 leading-none text-primary/70 hover:bg-primary/10 hover:text-primary"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="mt-2 flex items-start gap-2">
        <div className="flex-1">
          <Input
            aria-label="Nơi làm việc"
            placeholder="Ví dụ: Quận 7, TP. Hồ Chí Minh"
            maxLength={MAX_LOCATION_LENGTH}
            value={draft}
            disabled={value.length >= MAX_LOCATIONS}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addLocation();
              }
            }}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => addLocation()}
          disabled={!draft.trim() || value.length >= MAX_LOCATIONS}
        >
          Thêm
        </Button>
      </div>

      {suggestions.length > 0 && value.length < MAX_LOCATIONS && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => addLocation(item)}
              className="rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink transition-colors hover:border-primary hover:text-primary"
            >
              + {item}
            </button>
          ))}
        </div>
      )}

      <p className="mt-1.5 text-xs text-muted">
        Nhấn Enter để thêm từng nơi làm việc. Tối đa {MAX_LOCATIONS} nơi.
      </p>
    </fieldset>
  );
}

function PreferenceForm({
  initialValue,
  isPending,
  error,
  onSubmit,
}: {
  initialValue: CandidatePreferenceResponse;
  isPending: boolean;
  error?: string;
  onSubmit: (payload: UpdateCandidatePreferenceRequest) => void;
}) {
  const [desiredTitle, setDesiredTitle] = useState(initialValue.desiredTitle ?? '');
  const [locations, setLocations] = useState<string[]>(initialValue.preferredLocations ?? []);
  const [employmentTypes, setEmploymentTypes] = useState<EmploymentType[]>(
    initialValue.employmentTypes ?? [],
  );
  const [salaryMin, setSalaryMin] = useState(
    initialValue.salaryMin === null ? '' : String(initialValue.salaryMin),
  );
  const [currency, setCurrency] = useState(initialValue.salaryCurrency || 'VND');
  const [remotePreference, setRemotePreference] = useState<RemotePreference>(
    initialValue.remotePreference ?? 'ANY',
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const toggleType = (type: EmploymentType) => {
    setEmploymentTypes((current) =>
      current.includes(type) ? current.filter((item) => item !== type) : [...current, type],
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (desiredTitle.trim().length > 180) {
      setLocalError('Vị trí mong muốn tối đa 180 ký tự.');
      return;
    }
    const parsedSalary = salaryMin.trim() === '' ? null : Number(salaryMin);
    if (parsedSalary !== null && (Number.isNaN(parsedSalary) || parsedSalary < 0)) {
      setLocalError('Mức lương tối thiểu không hợp lệ.');
      return;
    }
    if (locations.length > MAX_LOCATIONS) {
      setLocalError(`Chỉ được chọn tối đa ${MAX_LOCATIONS} nơi làm việc.`);
      return;
    }

    setLocalError(null);
    onSubmit({
      desiredTitle: desiredTitle.trim(),
      preferredLocations: locations,
      employmentTypes,
      salaryMin: parsedSalary,
      salaryCurrency: currency,
      remotePreference,
    });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {error && <Alert type="error" message={error} />}
      {localError && <Alert type="error" message={localError} />}

      <SectionCard
        title="Vị trí & nơi làm việc"
        description="Giúp hệ thống gợi ý công việc đúng nhu cầu của bạn."
      >
        <div className="space-y-4">
          <Input
            label="Vị trí mong muốn"
            maxLength={180}
            placeholder="e.g. Frontend Engineer"
            value={desiredTitle}
            onChange={(e) => setDesiredTitle(e.target.value)}
          />
          <LocationInput value={locations} onChange={setLocations} />
        </div>
      </SectionCard>

      <SectionCard title="Loại hình công việc" description="Chọn một hoặc nhiều hình thức phù hợp.">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Loại hình công việc">
          {EMPLOYMENT_TYPES.map((type) => {
            const selected = employmentTypes.includes(type.value);
            return (
              <button
                key={type.value}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleType(type.value)}
                className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  selected
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Lương & hình thức làm việc" description="Mức lương tối thiểu bạn mong muốn.">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Lương tối thiểu"
              type="number"
              min={0}
              step={100000}
              inputMode="numeric"
              placeholder="0"
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
            />
            <Select
              label="Đơn vị tiền tệ"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="VND">VND</option>
              <option value="USD">USD</option>
            </Select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SALARY_RANGES.map((range) => (
              <button
                key={range.value}
                type="button"
                onClick={() => setSalaryMin(String(range.value))}
                className={`rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  salaryMin === String(range.value)
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>

          <Select
            label="Hình thức làm việc"
            value={remotePreference}
            onChange={(e) => setRemotePreference(e.target.value as RemotePreference)}
          >
            {REMOTE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </SectionCard>

      <div className="flex items-center justify-end">
        <Button type="submit" isLoading={isPending} className="rounded-full px-6">
          Lưu nguyện vọng
        </Button>
      </div>
    </form>
  );
}

export function CandidatePreferences() {
  const queryClient = useQueryClient();
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const preferencesQuery = useQuery({
    queryKey: candidateKeys.preferences(),
    queryFn: candidateApi.getPreferences,
  });

  const profileQuery = useQuery({
    queryKey: candidateKeys.profile(),
    queryFn: candidateApi.getProfile,
    retry: false,
  });

  const savePreferences = useMutation({
    mutationFn: candidateApi.savePreferences,
    onSuccess: (preferences) => {
      queryClient.setQueryData(candidateKeys.preferences(), preferences);
      setSavedMessage('Đã lưu nguyện vọng việc làm.');
    },
  });

  if (preferencesQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (preferencesQuery.error) {
    return <Alert type="error" message={preferencesQuery.error.message} />;
  }

  const preferences = preferencesQuery.data;
  const isSaved = preferences.updatedAt !== null;

  return (
    <div className="space-y-5">
      <CandidatePageHeader
        title="Nguyện vọng việc làm"
        description="Khai báo vị trí, nơi làm việc và mức lương mong muốn để nhận gợi ý chính xác hơn."
      />

      {!isSaved && (
        <Alert
          type="info"
          message="Bạn chưa lưu nguyện vọng nào. Các giá trị bên dưới là mặc định."
        />
      )}
      {savedMessage && <Alert type="success" message={savedMessage} />}
      {savePreferences.error && (
        <Alert type="error" message={savePreferences.error.message} />
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <PreferenceForm
          key={preferences.updatedAt ?? 'new-preferences'}
          initialValue={preferences}
          isPending={savePreferences.isPending}
          onSubmit={(payload) => savePreferences.mutate(payload)}
        />

        <aside className="lg:sticky lg:top-20">
          <CandidateSidebarCard
            profile={profileQuery.data ?? null}
            preferences={preferences}
          />
        </aside>
      </div>
    </div>
  );
}
