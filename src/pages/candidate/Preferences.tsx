import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { candidateApi, candidateKeys } from '@/services/candidateApi';
import type {
  CandidatePreferenceResponse,
  EmploymentType,
  RemotePreference,
  UpdateCandidatePreferenceRequest,
} from '@/types/candidate';

const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: 'FULL_TIME', label: 'Toàn thời gian' },
  { value: 'PART_TIME', label: 'Bán thời gian' },
  { value: 'CONTRACT', label: 'Hợp đồng' },
  { value: 'INTERNSHIP', label: 'Thực tập' },
  { value: 'FREELANCE', label: 'Tự do' },
];

const REMOTE_OPTIONS: { value: RemotePreference; label: string }[] = [
  { value: 'ANY', label: 'Không yêu cầu' },
  { value: 'ONSITE', label: 'Tại văn phòng' },
  { value: 'HYBRID', label: 'Kết hợp' },
  { value: 'REMOTE', label: 'Từ xa' },
];

/** Backend allows at most 10 locations of up to 100 characters each. */
const MAX_LOCATIONS = 10;
const MAX_LOCATION_LENGTH = 100;

function LocationInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const addLocation = () => {
    const trimmed = draft.trim();
    if (!trimmed || value.includes(trimmed) || value.length >= MAX_LOCATIONS) return;
    onChange([...value, trimmed]);
    setDraft('');
  };

  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">Nơi làm việc</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {value.map((location) => (
          <span
            key={location}
            className="inline-flex items-center gap-1.5 rounded-full border border-ai bg-ai-soft py-1 pl-3 pr-2 text-xs font-semibold text-ai"
          >
            {location}
            <button
              type="button"
              aria-label={`Xoá ${location}`}
              onClick={() => onChange(value.filter((item) => item !== location))}
              className="rounded-full px-1 leading-none text-ai/70 hover:bg-ai/10 hover:text-ai"
            >
              ×
            </button>
          </span>
        ))}
      </div>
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
          onClick={addLocation}
          disabled={!draft.trim() || value.length >= MAX_LOCATIONS}
        >
          Thêm
        </Button>
      </div>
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
    const locationList = locations;
    if (locationList.length > MAX_LOCATIONS) {
      setLocalError(`Chỉ được chọn tối đa ${MAX_LOCATIONS} nơi làm việc.`);
      return;
    }

    setLocalError(null);
    onSubmit({
      desiredTitle: desiredTitle.trim(),
      preferredLocations: locationList,
      employmentTypes,
      salaryMin: parsedSalary,
      salaryCurrency: currency,
      remotePreference,
    });
  };

  return (
    <Card>
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-ai">Nguyện vọng</p>
        <h2 className="mt-1 text-xl font-semibold text-ink">Việc làm mong muốn</h2>
        <p className="mt-1 text-sm text-muted">
          Giúp hệ thống gợi ý những công việc phù hợp với bạn.
        </p>
      </div>

      {(error || localError) && (
        <Alert type="error" message={error ?? localError ?? ''} className="mb-5" />
      )}

      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        <Input
          label="Vị trí mong muốn"
          maxLength={180}
          placeholder="e.g. Frontend Engineer"
          value={desiredTitle}
          onChange={(e) => setDesiredTitle(e.target.value)}
        />

        <LocationInput value={locations} onChange={setLocations} />

        <fieldset>
          <legend className="text-sm font-medium text-ink">Loại hình công việc</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {EMPLOYMENT_TYPES.map((type) => {
              const selected = employmentTypes.includes(type.value);
              return (
                <button
                  key={type.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleType(type.value)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-ai bg-ai-soft text-ai'
                      : 'border-line bg-surface text-muted hover:border-ai/40 hover:text-ink'
                  }`}
                >
                  {type.label}
                </button>
              );
            })}
          </div>
        </fieldset>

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

        <Button type="submit" isLoading={isPending}>
          Lưu nguyện vọng
        </Button>
      </form>
    </Card>
  );
}

export function CandidatePreferences() {
  const queryClient = useQueryClient();
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const preferencesQuery = useQuery({
    queryKey: candidateKeys.preferences(),
    queryFn: candidateApi.getPreferences,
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
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (preferencesQuery.error) {
    return <Alert type="error" message={preferencesQuery.error.message} />;
  }

  const preferences = preferencesQuery.data;
  const isSaved = preferences.updatedAt !== null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Không gian ứng viên
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Nguyện vọng việc làm</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Khai báo vị trí, nơi làm việc và mức lương mong muốn để nhận gợi ý chính xác hơn.
        </p>
      </header>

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

      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <PreferenceForm
          key={preferences.updatedAt ?? 'new-preferences'}
          initialValue={preferences}
          isPending={savePreferences.isPending}
          onSubmit={(payload) => savePreferences.mutate(payload)}
        />

        <Card>
          <h2 className="text-sm font-semibold text-ink">Tóm tắt nguyện vọng</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Vị trí</dt>
              <dd className="mt-0.5 text-ink">{preferences.desiredTitle || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Nơi làm việc</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {preferences.preferredLocations?.length ? (
                  preferences.preferredLocations.map((location) => (
                    <Badge key={location}>{location}</Badge>
                  ))
                ) : (
                  <span className="text-muted">—</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Hình thức</dt>
              <dd className="mt-0.5 text-ink">
                {REMOTE_OPTIONS.find((option) => option.value === preferences.remotePreference)?.label ??
                  preferences.remotePreference}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Lương tối thiểu</dt>
              <dd className="mt-0.5 text-ink tabular-nums">
                {preferences.salaryMin === null
                  ? '—'
                  : `${preferences.salaryMin.toLocaleString('vi-VN')} ${preferences.salaryCurrency}`}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
