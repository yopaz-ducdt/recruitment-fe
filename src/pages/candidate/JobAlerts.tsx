import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { SkillPicker } from '@/components/common/SkillPicker';
import { CandidatePageHeader } from '@/components/candidate/CandidatePageHeader';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { jobAlertApi, jobAlertKeys } from '@/services/jobAlertApi';
import { extractApiErrors } from '@/utils/validation';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORKPLACE_TYPE_LABELS,
  formatDateTime,
  formatSalary,
} from '@/utils/jobFormat';
import type { CategoryTreeNode } from '@/types/foundation';
import type {
  EmploymentType,
  ExperienceLevel,
  SelectedSkill,
  WorkplaceType,
} from '@/types/job';
import type {
  CreateJobAlertRequest,
  JobAlertFilters,
  JobAlertFrequency,
  JobAlertResponse,
  UpdateJobAlertRequest,
} from '@/types/jobAlert';

const FREQUENCY_META: Record<JobAlertFrequency, { label: string; hint: string }> = {
  INSTANT: { label: 'Ngay khi có tin', hint: 'Kiểm tra mỗi 15 phút và báo ngay khi có tin mới.' },
  DAILY: { label: 'Hằng ngày', hint: 'Tổng hợp tin mới mỗi ngày một lần.' },
  WEEKLY: { label: 'Hằng tuần', hint: 'Tổng hợp tin mới mỗi tuần một lần.' },
};

interface FlatCategory {
  id: number;
  name: string;
  depth: number;
}

const flattenCategories = (nodes: CategoryTreeNode[], depth = 0): FlatCategory[] =>
  nodes.flatMap((node) => [
    { id: node.id, name: node.name, depth },
    ...flattenCategories(node.children, depth + 1),
  ]);

const hasFilterCondition = (filters: JobAlertFilters): boolean =>
  Boolean(
    filters.keyword?.trim() ||
      filters.location?.trim() ||
      filters.employmentType ||
      filters.workplaceType ||
      filters.experienceLevel ||
      filters.salaryMin !== null ||
      filters.categoryId !== null ||
      (filters.skillIds && filters.skillIds.length > 0),
  );

const filterSummary = (
  alert: JobAlertResponse,
  categoryNames: Map<number, string>,
): string[] => {
  const filters = alert.filters;
  const parts: string[] = [];
  if (filters.keyword?.trim()) parts.push(`Từ khóa: ${filters.keyword.trim()}`);
  if (filters.location?.trim()) parts.push(`Địa điểm: ${filters.location.trim()}`);
  if (filters.employmentType) {
    parts.push(EMPLOYMENT_TYPE_LABELS[filters.employmentType]);
  }
  if (filters.workplaceType) {
    parts.push(WORKPLACE_TYPE_LABELS[filters.workplaceType]);
  }
  if (filters.experienceLevel) {
    parts.push(EXPERIENCE_LEVEL_LABELS[filters.experienceLevel]);
  }
  if (filters.salaryMin !== null) {
    parts.push(formatSalary(filters.salaryMin, null, filters.salaryCurrency ?? 'VND'));
  }
  if (filters.categoryId !== null) {
    parts.push(categoryNames.get(filters.categoryId) ?? `Danh mục #${filters.categoryId}`);
  }
  if (filters.skillIds?.length) {
    parts.push(`${filters.skillIds.length} kỹ năng`);
  }
  return parts;
};

interface JobAlertFormProps {
  initial: JobAlertResponse | null;
  categories: FlatCategory[];
  skillNames: Map<number, string>;
  isPending: boolean;
  error: string | null;
  onSubmit: (payload: CreateJobAlertRequest | UpdateJobAlertRequest) => void;
  onCancel: () => void;
}

function JobAlertForm({
  initial,
  categories,
  skillNames,
  isPending,
  error,
  onSubmit,
  onCancel,
}: JobAlertFormProps) {
  const initialFilters = initial?.filters;
  const [name, setName] = useState(initial?.name ?? '');
  const [frequency, setFrequency] = useState<JobAlertFrequency>(initial?.frequency ?? 'DAILY');
  const [keyword, setKeyword] = useState(initialFilters?.keyword ?? '');
  const [location, setLocation] = useState(initialFilters?.location ?? '');
  const [employmentType, setEmploymentType] = useState<EmploymentType | ''>(
    initialFilters?.employmentType ?? '',
  );
  const [workplaceType, setWorkplaceType] = useState<WorkplaceType | ''>(
    initialFilters?.workplaceType ?? '',
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | ''>(
    initialFilters?.experienceLevel ?? '',
  );
  const [categoryId, setCategoryId] = useState(
    initialFilters?.categoryId === null || initialFilters?.categoryId === undefined
      ? ''
      : String(initialFilters.categoryId),
  );
  const [salaryMin, setSalaryMin] = useState(
    initialFilters?.salaryMin === null || initialFilters?.salaryMin === undefined
      ? ''
      : String(initialFilters.salaryMin),
  );
  const [salaryCurrency, setSalaryCurrency] = useState(
    initialFilters?.salaryCurrency ?? 'VND',
  );
  const [skills, setSkills] = useState<SelectedSkill[]>(
    (initialFilters?.skillIds ?? []).map((skillId) => ({
      skillId,
      name: skillNames.get(skillId) ?? `Kỹ năng #${skillId}`,
    })),
  );
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length > 120) {
      setFieldError('Tên alert từ 1 đến 120 ký tự.');
      return;
    }

    const filters: JobAlertFilters = {
      keyword: keyword.trim() || null,
      skillIds: skills.map((skill) => skill.skillId),
      location: location.trim() || null,
      employmentType: employmentType || null,
      workplaceType: workplaceType || null,
      experienceLevel: experienceLevel || null,
      salaryMin: salaryMin.trim() === '' ? null : Number(salaryMin),
      salaryCurrency: salaryMin.trim() === '' ? null : salaryCurrency,
      categoryId: categoryId === '' ? null : Number(categoryId),
    };

    if (!hasFilterCondition(filters)) {
      setFieldError('Cần ít nhất một điều kiện lọc để tạo job alert.');
      return;
    }
    if (filters.salaryMin !== null && (!Number.isFinite(filters.salaryMin) || filters.salaryMin < 0)) {
      setFieldError('Mức lương tối thiểu không hợp lệ.');
      return;
    }

    setFieldError(null);
    onSubmit({
      name: trimmedName,
      filters,
      frequency,
    });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {error && <Alert type="error" message={error} />}
      {fieldError && <Alert type="error" message={fieldError} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Tên alert"
          required
          maxLength={120}
          value={name}
          placeholder="Ví dụ: React tại Hà Nội"
          onChange={(event) => setName(event.target.value)}
        />
        <Select
          label="Tần suất thông báo"
          value={frequency}
          onChange={(event) => setFrequency(event.target.value as JobAlertFrequency)}
        >
          {(Object.keys(FREQUENCY_META) as JobAlertFrequency[]).map((value) => (
            <option key={value} value={value}>
              {FREQUENCY_META[value].label}
            </option>
          ))}
        </Select>
      </div>
      <p className="text-[12px] text-muted">{FREQUENCY_META[frequency].hint}</p>

      <section className="border-t border-line pt-4">
        <h3 className="text-sm font-bold text-ink-strong">Điều kiện lọc</h3>
        <p className="mt-1 text-[12px] text-muted">
          Job alert dùng cùng bộ lọc với trang tìm việc. Cần ít nhất một điều kiện.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Từ khóa"
            maxLength={200}
            value={keyword}
            placeholder="Ví dụ: React, Backend..."
            onChange={(event) => setKeyword(event.target.value)}
          />
          <Input
            label="Địa điểm"
            maxLength={250}
            value={location}
            placeholder="Ví dụ: Hà Nội"
            onChange={(event) => setLocation(event.target.value)}
          />
          <Select
            label="Hình thức làm việc"
            value={employmentType}
            onChange={(event) =>
              setEmploymentType(event.target.value as EmploymentType | '')
            }
          >
            <option value="">Tất cả hình thức</option>
            {(Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]).map((value) => (
              <option key={value} value={value}>
                {EMPLOYMENT_TYPE_LABELS[value]}
              </option>
            ))}
          </Select>
          <Select
            label="Chế độ làm việc"
            value={workplaceType}
            onChange={(event) =>
              setWorkplaceType(event.target.value as WorkplaceType | '')
            }
          >
            <option value="">Tất cả chế độ</option>
            {(Object.keys(WORKPLACE_TYPE_LABELS) as WorkplaceType[]).map((value) => (
              <option key={value} value={value}>
                {WORKPLACE_TYPE_LABELS[value]}
              </option>
            ))}
          </Select>
          <Select
            label="Cấp bậc / kinh nghiệm"
            value={experienceLevel}
            onChange={(event) =>
              setExperienceLevel(event.target.value as ExperienceLevel | '')
            }
          >
            <option value="">Tất cả cấp bậc</option>
            {(Object.keys(EXPERIENCE_LEVEL_LABELS) as ExperienceLevel[]).map((value) => (
              <option key={value} value={value}>
                {EXPERIENCE_LEVEL_LABELS[value]}
              </option>
            ))}
          </Select>
          <Select
            label="Danh mục nghề"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {'— '.repeat(category.depth)}
                {category.name}
              </option>
            ))}
          </Select>
          <Input
            label="Lương tối thiểu"
            type="number"
            min={0}
            step={100000}
            value={salaryMin}
            placeholder="Để trống nếu không lọc"
            onChange={(event) => setSalaryMin(event.target.value)}
          />
          <Select
            label="Đơn vị tiền tệ"
            value={salaryCurrency}
            onChange={(event) => setSalaryCurrency(event.target.value)}
          >
            <option value="VND">VND</option>
            <option value="USD">USD</option>
          </Select>
        </div>

        <div className="mt-4">
          <SkillPicker
            selected={skills}
            onChange={setSkills}
            max={20}
            label="Kỹ năng"
            hint="Chọn kỹ năng bắt buộc phải có trong tin tuyển dụng."
          />
        </div>
      </section>

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={onCancel} disabled={isPending}>
          Hủy
        </Button>
        <Button type="submit" isLoading={isPending}>
          {initial ? 'Lưu thay đổi' : 'Tạo job alert'}
        </Button>
      </div>
    </form>
  );
}

export function JobAlerts() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<JobAlertResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const alertsQuery = useQuery({
    queryKey: jobAlertKeys.list(),
    queryFn: jobAlertApi.list,
  });

  const categoriesQuery = useQuery({
    queryKey: foundationKeys.categories(),
    queryFn: foundationApi.getCategories,
    staleTime: 10 * 60 * 1000,
  });

  const skillsQuery = useQuery({
    queryKey: [...foundationKeys.skills(), 'alert-names', 50],
    queryFn: () => foundationApi.getSkills('', 50),
    staleTime: 10 * 60 * 1000,
  });

  const save = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | null;
      payload: CreateJobAlertRequest | UpdateJobAlertRequest;
    }) =>
      id === null
        ? jobAlertApi.create(payload as CreateJobAlertRequest)
        : jobAlertApi.update(id, payload),
    onSuccess: async (_, variables) => {
      setFormOpen(false);
      setEditing(null);
      setActionError(null);
      setNotice(variables.id === null ? 'Đã tạo job alert.' : 'Đã cập nhật job alert.');
      await queryClient.invalidateQueries({ queryKey: jobAlertKeys.all });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const toggle = useMutation({
    mutationFn: (alert: JobAlertResponse) =>
      jobAlertApi.update(alert.id, { enabled: !alert.enabled }),
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: jobAlertKeys.all });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const remove = useMutation({
    mutationFn: jobAlertApi.remove,
    onSuccess: async () => {
      setConfirmDeleteId(null);
      setActionError(null);
      setNotice('Đã xóa job alert.');
      await queryClient.invalidateQueries({ queryKey: jobAlertKeys.all });
    },
    onError: (error) => setActionError(extractApiErrors(error).generalError),
  });

  const flatCategories = flattenCategories(categoriesQuery.data ?? []);
  const categoryNames = new Map(flatCategories.map((category) => [category.id, category.name]));
  const skillNames = new Map((skillsQuery.data ?? []).map((skill) => [skill.id, skill.name]));
  const alerts = alertsQuery.data ?? [];
  const atLimit = alerts.length >= 10;

  return (
    <div className="space-y-5">
      <CandidatePageHeader
        title="Job alert của tôi"
        description="Tạo bộ lọc và nhận thông báo khi có tin tuyển dụng mới phù hợp."
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && !formOpen && <Alert type="error" message={actionError} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3 text-sm font-semibold">
          <Link to="/candidate/saved-jobs" className="text-primary hover:text-primary-strong">
            Việc làm đã lưu →
          </Link>
          <Link to="/candidate/followed-companies" className="text-primary hover:text-primary-strong">
            Công ty đang theo dõi →
          </Link>
        </div>
        <Button
          size="sm"
          disabled={atLimit}
          onClick={() => {
            setEditing(null);
            setActionError(null);
            setFormOpen(true);
          }}
        >
          + Tạo job alert
        </Button>
      </div>

      {atLimit && (
        <Alert
          type="info"
          message="Bạn đã đạt giới hạn 10 job alert. Xóa bớt một alert để tạo mới."
        />
      )}

      {alertsQuery.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full rounded-panel" />
          <Skeleton className="h-28 w-full rounded-panel" />
        </div>
      ) : alertsQuery.error ? (
        <Alert type="error" message={alertsQuery.error.message} />
      ) : alerts.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">Chưa có job alert nào</h2>
          <p className="mt-1 text-sm text-muted">
            Tạo alert đầu tiên để không bỏ lỡ tin tuyển dụng phù hợp.
          </p>
          <Button
            className="mt-4"
            size="sm"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            + Tạo job alert
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const summaries = filterSummary(alert, categoryNames);
            return (
              <Card key={alert.id} className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-ink-strong">{alert.name}</h2>
                      <Badge variant={alert.enabled ? 'success' : 'neutral'}>
                        {alert.enabled ? 'Đang bật' : 'Đang tắt'}
                      </Badge>
                      <Badge variant="ai">{FREQUENCY_META[alert.frequency].label}</Badge>
                    </div>
                    {summaries.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {summaries.map((summary) => (
                          <span
                            key={summary}
                            className="rounded-full bg-surface-muted px-2.5 py-[3px] text-[12px] font-medium text-ink"
                          >
                            {summary}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-[12px] text-muted">Chưa có điều kiện lọc.</p>
                    )}
                    <p className="mt-2 text-[12px] text-muted">
                      {alert.lastCheckedAt
                        ? `Kiểm tra lần cuối ${formatDateTime(alert.lastCheckedAt)}`
                        : 'Chưa kiểm tra lần nào'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <Button
                      size="sm"
                      variant={alert.enabled ? 'ghost' : 'outline'}
                      isLoading={toggle.isPending && toggle.variables?.id === alert.id}
                      onClick={() => toggle.mutate(alert)}
                    >
                      {alert.enabled ? 'Tắt' : 'Bật'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(alert);
                        setActionError(null);
                        setFormOpen(true);
                      }}
                    >
                      Sửa
                    </Button>
                    {confirmDeleteId === alert.id ? (
                      <Button
                        size="sm"
                        variant="danger"
                        isLoading={remove.isPending && remove.variables === alert.id}
                        onClick={() => remove.mutate(alert.id)}
                      >
                        Xác nhận xóa
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger hover:bg-danger-soft"
                        onClick={() => setConfirmDeleteId(alert.id)}
                      >
                        Xóa
                      </Button>
                    )}
                    {confirmDeleteId === alert.id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Hủy
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => {
          if (!save.isPending) {
            setFormOpen(false);
            setEditing(null);
            setActionError(null);
          }
        }}
        title={editing ? 'Chỉnh sửa job alert' : 'Tạo job alert'}
        description="Nhận thông báo trong ứng dụng và qua email khi có tin mới khớp bộ lọc."
        size="xl"
      >
        <JobAlertForm
          key={editing?.id ?? 'new'}
          initial={editing}
          categories={flatCategories}
          skillNames={skillNames}
          isPending={save.isPending}
          error={actionError}
          onSubmit={(payload) =>
            save.mutate({ id: editing?.id ?? null, payload })
          }
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
            setActionError(null);
          }}
        />
      </Modal>
    </div>
  );
}
