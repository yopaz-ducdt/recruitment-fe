import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { SkillPicker } from '@/components/common/SkillPicker';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { ArrowLeftIcon } from '@/components/jobs/icons';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { recruiterJobApi, recruiterJobKeys } from '@/services/recruiterJobApi';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORKPLACE_TYPE_LABELS,
  formatDateTime,
} from '@/utils/jobFormat';
import { extractApiErrors } from '@/utils/validation';
import type { ApiErrorResponse } from '@/types/api';
import type { CategoryTreeNode } from '@/types/foundation';
import type {
  EmploymentType,
  ExperienceLevel,
  JobRequest,
  JobSkillInput,
  RecruiterJob,
  SelectedSkill,
  WorkplaceType,
} from '@/types/job';

const EMPLOYMENT_ORDER: EmploymentType[] = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERNSHIP',
  'FREELANCE',
];
const EXPERIENCE_ORDER: ExperienceLevel[] = [
  'NO_EXPERIENCE',
  'JUNIOR',
  'MIDDLE',
  'SENIOR',
  'LEAD',
  'MANAGER',
];
const WORKPLACE_ORDER: WorkplaceType[] = ['ONSITE', 'HYBRID', 'REMOTE'];
const MAX_SKILLS = 20;

interface SkillDraft {
  skillId: number;
  name: string;
  isRequired: boolean;
  weight: string;
}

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

const isNotFound = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) && error.response?.status === 404;

interface JobEditorFormProps {
  job: RecruiterJob | null;
  categories: CategoryTreeNode[];
  companyVerified: boolean;
  hasCompany: boolean;
  companyLoading: boolean;
  companyError?: string | null;
  routeNotice?: string | null;
  routeError?: string | null;
}

function JobEditorForm({
  job,
  categories,
  companyVerified,
  hasCompany,
  companyLoading,
  companyError,
  routeNotice,
  routeError,
}: JobEditorFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState(job?.title ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(job?.category?.id ?? null);
  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    job?.employmentType ?? 'FULL_TIME',
  );
  const [workplaceType, setWorkplaceType] = useState<WorkplaceType>(
    job?.workplaceType ?? 'ONSITE',
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | ''>(
    job ? (job.experienceLevel ?? '') : 'JUNIOR',
  );
  const [minExperienceMonths, setMinExperienceMonths] = useState(
    String(job?.minExperienceMonths ?? 0),
  );
  const [location, setLocation] = useState(job?.location ?? '');
  const [openings, setOpenings] = useState(String(job?.openings ?? 1));
  const [salaryMin, setSalaryMin] = useState(
    job?.salaryMin === null || job?.salaryMin === undefined ? '' : String(job.salaryMin),
  );
  const [salaryMax, setSalaryMax] = useState(
    job?.salaryMax === null || job?.salaryMax === undefined ? '' : String(job.salaryMax),
  );
  const [salaryCurrency, setSalaryCurrency] = useState(job?.salaryCurrency || 'VND');
  const [expiresAt, setExpiresAt] = useState(() => {
    const value = job?.expiresAt;
    return value && new Date(value).getTime() > Date.now() ? value.slice(0, 10) : '';
  });
  const [description, setDescription] = useState(job?.description ?? '');
  const [requirements, setRequirements] = useState(job?.requirements ?? '');
  const [benefits, setBenefits] = useState(job?.benefits ?? '');
  const [skills, setSkills] = useState<SkillDraft[]>(
    job?.skills.map((skill) => ({
      skillId: skill.skillId,
      name: skill.name,
      isRequired: skill.isRequired,
      weight: String(skill.weight),
    })) ?? [],
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(routeNotice ?? null);

  const readOnly = job !== null && job.status !== 'DRAFT' && job.status !== 'PAUSED';
  const flatCategories = flattenCategories(categories);

  const buildPayload = (): JobRequest => ({
    title: title.trim(),
    description: description.trim(),
    requirements: requirements.trim(),
    benefits: benefits.trim(),
    employmentType,
    workplaceType,
    experienceLevel: experienceLevel === '' ? null : experienceLevel,
    minExperienceMonths: Number(minExperienceMonths) || 0,
    salaryMin: salaryMin.trim() === '' ? null : Number(salaryMin),
    salaryMax: salaryMax.trim() === '' ? null : Number(salaryMax),
    salaryCurrency,
    location: location.trim(),
    openings: Number(openings) || 1,
    categoryId,
  });

  const buildSkills = (): JobSkillInput[] =>
    skills.map((skill) => ({
      skillId: skill.skillId,
      isRequired: skill.isRequired,
      weight: Number(skill.weight) || 1,
    }));

  const publishJob = useMutation({
    mutationFn: ({ id, expiresAt: publishDate }: { id: number; title: string; expiresAt: string | null }) =>
      recruiterJobApi.changeStatus(id, {
        action: 'PUBLISH',
        expiresAt: publishDate ? `${publishDate}T23:59:59` : null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all });
      navigate('/recruiter/jobs', { replace: true });
    },
    onError: (error, variables) => {
      navigate(`/recruiter/jobs/${variables.id}/edit`, {
        replace: true,
        state: { error: extractApiErrors(error).generalError },
      });
    },
  });

  const saveJob = useMutation({
    mutationFn: async (publish: boolean) => {
      const payload = buildPayload();
      const saved = job
        ? await recruiterJobApi.update(job.id, payload)
        : await recruiterJobApi.create(payload);

      await recruiterJobApi.updateSkills(saved.id, buildSkills());
      return { saved, publish };
    },
    onSuccess: async ({ saved, publish }) => {
      await queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all });
      if (publish) {
        publishJob.mutate({
          id: saved.id,
          title: saved.title,
          expiresAt: expiresAt || null,
        });
        return;
      }
      if (!job) {
        navigate(`/recruiter/jobs/${saved.id}/edit`, {
          replace: true,
          state: { notice: 'Đã lưu tin tuyển dụng ở trạng thái bản nháp.' },
        });
        return;
      }
      setNotice('Đã lưu thay đổi.');
    },
  });

  const saveError = saveJob.error ? extractApiErrors(saveJob.error) : null;

  const validate = (publish: boolean): Record<string, string> => {
    const errors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 5) {
      errors.title = 'Tiêu đề phải có ít nhất 5 ký tự.';
    } else if (trimmedTitle.length > 200) {
      errors.title = 'Tiêu đề tối đa 200 ký tự.';
    }
    if (!description.trim()) {
      errors.description = 'Mô tả công việc không được để trống.';
    } else if (description.length > 10000) {
      errors.description = 'Mô tả công việc tối đa 10000 ký tự.';
    }
    if (requirements.length > 10000) {
      errors.requirements = 'Yêu cầu ứng viên tối đa 10000 ký tự.';
    }
    if (benefits.length > 5000) {
      errors.benefits = 'Quyền lợi tối đa 5000 ký tự.';
    }
    if (location.length > 250) {
      errors.location = 'Địa điểm tối đa 250 ký tự.';
    }
    const openingsValue = Number(openings);
    if (!Number.isInteger(openingsValue) || openingsValue < 1 || openingsValue > 1000) {
      errors.openings = 'Số lượng tuyển từ 1 đến 1000.';
    }
    const monthsValue = Number(minExperienceMonths);
    if (!Number.isInteger(monthsValue) || monthsValue < 0 || monthsValue > 600) {
      errors.minExperienceMonths = 'Số tháng kinh nghiệm từ 0 đến 600.';
    }
    const min = salaryMin.trim() === '' ? null : Number(salaryMin);
    const max = salaryMax.trim() === '' ? null : Number(salaryMax);
    if (min !== null && (Number.isNaN(min) || min < 0)) {
      errors.salaryMin = 'Mức lương tối thiểu không hợp lệ.';
    }
    if (max !== null && (Number.isNaN(max) || max < 0)) {
      errors.salaryMax = 'Mức lương tối đa không hợp lệ.';
    }
    if (min !== null && max !== null && min > max) {
      errors.salaryMax = 'Mức lương tối đa phải lớn hơn hoặc bằng mức tối thiểu.';
    }
    if (skills.length > MAX_SKILLS) {
      errors.skills = `Mỗi tin chỉ được tối đa ${MAX_SKILLS} kỹ năng.`;
    }
    if (skills.some((skill) => {
      const weight = Number(skill.weight);
      return Number.isNaN(weight) || weight < 0.1 || weight > 10;
    })) {
      errors.skills = 'Trọng số kỹ năng phải từ 0.1 đến 10.';
    }
    if (publish && expiresAt) {
      const publishDate = new Date(`${expiresAt}T23:59:59`);
      const now = new Date();
      if (publishDate.getTime() <= now.getTime()) {
        errors.expiresAt = 'Hạn đăng tin phải sau thời điểm hiện tại.';
      }
    }
    if (publish && !skills.some((skill) => skill.isRequired)) {
      errors.skills = 'Cần ít nhất một kỹ năng bắt buộc trước khi đăng tin.';
    }
    return errors;
  };

  const handleSubmit = (publish: boolean) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validate(publish);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setNotice(null);
      return;
    }
    setFieldErrors({});
    saveJob.mutate(publish);
  };

  const updateSkill = (skillId: number, patch: Partial<SkillDraft>) => {
    setSkills((current) =>
      current.map((skill) => (skill.skillId === skillId ? { ...skill, ...patch } : skill)),
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link
        to="/recruiter/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" />
        Quay lại danh sách tin
      </Link>

      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {job ? 'Chỉnh sửa tin' : 'Tin tuyển dụng mới'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-[26px] font-bold leading-8 text-ink-strong sm:text-3xl">
              {job ? job.title : 'Đăng tin tuyển dụng'}
            </h1>
            {job && <JobStatusBadge status={job.status} />}
          </div>
          {job && (
            <p className="mt-1 text-[12px] text-muted">
              Cập nhật lần cuối {formatDateTime(job.updatedAt)}
            </p>
          )}
        </div>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {routeError && <Alert type="error" message={routeError} />}
      {companyError && <Alert type="error" message={companyError} />}
      {saveError?.generalError && <Alert type="error" message={saveError.generalError} />}
      {!companyLoading && !companyError && !hasCompany && (
        <Alert
          type="warning"
          title="Bạn chưa thuộc công ty nào"
          message="Cần đăng ký công ty hoặc gia nhập công ty đã xác minh trước khi đăng tin."
        />
      )}
      {hasCompany && !companyVerified && (
        <Alert
          type="info"
          message="Công ty chưa được xác minh. Bạn có thể lưu bản nháp, nhưng chỉ đăng tin được khi công ty đã xác minh."
        />
      )}
      {readOnly && (
        <Alert
          type="warning"
          message="Tin đang tuyển, tạm dừng hoặc đã đóng nên không thể chỉnh sửa nội dung. Hãy tạm dừng tin từ danh sách nếu muốn sửa."
        />
      )}

      <form onSubmit={handleSubmit(false)} noValidate>
        <fieldset
          disabled={readOnly || saveJob.isPending}
          className="space-y-5 disabled:opacity-70"
        >
          <Card>
            <h2 className="text-base font-bold text-ink-strong">Thông tin cơ bản</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Tiêu đề tin tuyển dụng"
                  required
                  maxLength={200}
                  value={title}
                  error={fieldErrors.title}
                  placeholder="Ví dụ: Senior Frontend Engineer (React/TypeScript)"
                  onChange={(event) => setTitle(event.target.value)}
                />
              </div>

              <Select
                label="Danh mục nghề"
                value={categoryId === null ? '' : String(categoryId)}
                onChange={(event) =>
                  setCategoryId(event.target.value === '' ? null : Number(event.target.value))
                }
              >
                <option value="">Chưa phân loại</option>
                {flatCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {'— '.repeat(category.depth)}
                    {category.name}
                  </option>
                ))}
              </Select>

              <Input
                label="Địa điểm làm việc"
                maxLength={250}
                value={location}
                error={fieldErrors.location}
                placeholder="Ví dụ: Hà Nội"
                onChange={(event) => setLocation(event.target.value)}
              />

              <Select
                label="Hình thức làm việc"
                value={employmentType}
                onChange={(event) => setEmploymentType(event.target.value as EmploymentType)}
              >
                {EMPLOYMENT_ORDER.map((value) => (
                  <option key={value} value={value}>
                    {EMPLOYMENT_TYPE_LABELS[value]}
                  </option>
                ))}
              </Select>

              <Select
                label="Chế độ làm việc"
                value={workplaceType}
                onChange={(event) => setWorkplaceType(event.target.value as WorkplaceType)}
              >
                {WORKPLACE_ORDER.map((value) => (
                  <option key={value} value={value}>
                    {WORKPLACE_TYPE_LABELS[value]}
                  </option>
                ))}
              </Select>

              <Select
                label="Cấp bậc / kinh nghiệm"
                value={experienceLevel}
                onChange={(event) =>
                  setExperienceLevel(
                    event.target.value === '' ? '' : (event.target.value as ExperienceLevel),
                  )
                }
              >
                <option value="">Chưa xác định</option>
                {EXPERIENCE_ORDER.map((value) => (
                  <option key={value} value={value}>
                    {EXPERIENCE_LEVEL_LABELS[value]}
                  </option>
                ))}
              </Select>

              <Input
                label="Số tháng kinh nghiệm tối thiểu"
                type="number"
                min={0}
                max={600}
                step={1}
                value={minExperienceMonths}
                error={fieldErrors.minExperienceMonths}
                onChange={(event) => setMinExperienceMonths(event.target.value)}
              />

              <Input
                label="Số lượng tuyển"
                type="number"
                min={1}
                max={1000}
                step={1}
                value={openings}
                error={fieldErrors.openings}
                onChange={(event) => setOpenings(event.target.value)}
              />

              <Input
                label="Hạn đăng tin (tùy chọn)"
                type="date"
                value={expiresAt}
                error={fieldErrors.expiresAt}
                hint="Để trống để dùng số ngày mặc định của hệ thống; giới hạn tối đa do quản trị viên cấu hình."
                onChange={(event) => setExpiresAt(event.target.value)}
              />
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-bold text-ink-strong">Mức lương</h2>
            <p className="mt-1 text-[13px] text-muted">
              Để trống cả hai ô nếu mức lương thỏa thuận.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Input
                label="Lương tối thiểu"
                type="number"
                min={0}
                step={100000}
                inputMode="numeric"
                value={salaryMin}
                error={fieldErrors.salaryMin}
                placeholder="0"
                onChange={(event) => setSalaryMin(event.target.value)}
              />
              <Input
                label="Lương tối đa"
                type="number"
                min={0}
                step={100000}
                inputMode="numeric"
                value={salaryMax}
                error={fieldErrors.salaryMax}
                placeholder="0"
                onChange={(event) => setSalaryMax(event.target.value)}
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
          </Card>

          <Card>
            <h2 className="text-base font-bold text-ink-strong">Nội dung tin tuyển dụng</h2>
            <div className="mt-4 space-y-4">
              <Textarea
                label="Mô tả công việc"
                required
                rows={8}
                maxLength={10000}
                value={description}
                error={fieldErrors.description}
                placeholder="Mô tả vai trò, đội ngũ và phạm vi công việc..."
                onChange={(event) => setDescription(event.target.value)}
              />
              <Textarea
                label="Yêu cầu ứng viên"
                rows={6}
                maxLength={10000}
                value={requirements}
                error={fieldErrors.requirements}
                placeholder="Mỗi dòng một yêu cầu, ví dụ: 3+ năm kinh nghiệm React..."
                onChange={(event) => setRequirements(event.target.value)}
              />
              <Textarea
                label="Quyền lợi"
                rows={5}
                maxLength={5000}
                value={benefits}
                error={fieldErrors.benefits}
                placeholder="Mỗi dòng một quyền lợi, ví dụ: Bảo hiểm sức khỏe..."
                onChange={(event) => setBenefits(event.target.value)}
              />
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-ink-strong">Kỹ năng yêu cầu</h2>
                <p className="mt-1 text-[13px] text-muted">
                  AI dùng danh sách này để đối sánh với CV ứng viên. Đánh dấu kỹ năng bắt buộc và
                  trọng số để ưu tiên.
                </p>
              </div>
              <span className="text-[12px] text-muted tabular-nums">
                {skills.length}/{MAX_SKILLS}
              </span>
            </div>

            <div className="mt-4">
              <SkillPicker
                selected={skills.map(({ skillId, name }) => ({ skillId, name }))}
                onChange={(next: SelectedSkill[]) => {
                  const added = next.find(
                    (skill) => !skills.some((item) => item.skillId === skill.skillId),
                  );
                  if (added) {
                    setSkills((current) => [
                      ...current,
                      {
                        skillId: added.skillId,
                        name: added.name,
                        isRequired: true,
                        weight: '1',
                      },
                    ]);
                    return;
                  }
                  const removed = skills.find(
                    (skill) => !next.some((item) => item.skillId === skill.skillId),
                  );
                  if (removed) {
                    setSkills((current) =>
                      current.filter((skill) => skill.skillId !== removed.skillId),
                    );
                  }
                }}
                max={MAX_SKILLS}
                label="Thêm kỹ năng"
                hint={fieldErrors.skills ?? 'Tối đa 20 kỹ năng, trọng số từ 0.1 đến 10.'}
              />
            </div>

            {skills.length > 0 && (
              <div className="mt-4 space-y-2">
                {skills.map((skill) => (
                  <div
                    key={skill.skillId}
                    className="flex flex-col gap-2 rounded-panel border border-line bg-surface-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="text-sm font-semibold text-ink-strong">{skill.name}</span>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink">
                        <input
                          type="checkbox"
                          checked={skill.isRequired}
                          onChange={(event) =>
                            updateSkill(skill.skillId, { isRequired: event.target.checked })
                          }
                          className="size-4 rounded-[3px] accent-primary"
                        />
                        Bắt buộc
                      </label>
                      <label className="flex items-center gap-2 text-[13px] text-muted">
                        Trọng số
                        <input
                          type="number"
                          min={0.1}
                          max={10}
                          step={0.1}
                          value={skill.weight}
                          onChange={(event) =>
                            updateSkill(skill.skillId, { weight: event.target.value })
                          }
                          className="h-8 w-20 rounded-control border border-line bg-surface px-2 text-sm text-ink outline-none focus:border-primary"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="flex flex-col-reverse gap-2 rounded-panel border border-line bg-surface p-3 shadow-panel sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] text-muted">
              Đăng tin cần công ty đã xác minh và ít nhất một kỹ năng bắt buộc.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="submit"
                variant="outline"
                isLoading={saveJob.isPending && saveJob.variables === false}
                disabled={readOnly || companyLoading || !hasCompany || publishJob.isPending}
              >
                Lưu tin
              </Button>
              <Button
                type="button"
                isLoading={
                  (saveJob.isPending && saveJob.variables === true) || publishJob.isPending
                }
                disabled={readOnly || companyLoading || !hasCompany}
                onClick={() => {
                  const errors = validate(true);
                  if (Object.keys(errors).length > 0) {
                    setFieldErrors(errors);
                    setNotice(null);
                    return;
                  }
                  setFieldErrors({});
                  saveJob.mutate(true);
                }}
              >
                Lưu và đăng tin
              </Button>
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  );
}

export function RecruiterJobForm() {
  const { jobId } = useParams<{ jobId: string }>();
  const parsedId = jobId ? Number(jobId) : null;
  const numericId = parsedId !== null && Number.isFinite(parsedId) ? parsedId : null;
  const invalidId = jobId !== undefined && numericId === null;
  const location = useLocation();
  const state = (location.state ?? {}) as { notice?: string; error?: string };

  const jobQuery = useQuery({
    queryKey: recruiterJobKeys.detail(numericId ?? 0),
    queryFn: () => recruiterJobApi.get(numericId as number),
    enabled: numericId !== null,
    retry: false,
  });

  const categoriesQuery = useQuery({
    queryKey: foundationKeys.categories(),
    queryFn: foundationApi.getCategories,
    staleTime: 10 * 60 * 1000,
  });

  const companyQuery = useQuery({
    queryKey: foundationKeys.company(),
    queryFn: foundationApi.getMyCompany,
    retry: false,
  });

  const hasCompany = companyQuery.isSuccess;
  const companyVerified = companyQuery.data?.status === 'VERIFIED';
  const companyError =
    companyQuery.error && !isNotFound(companyQuery.error) ? companyQuery.error.message : null;

  if (invalidId) {
    return (
      <div className="space-y-4">
        <Link
          to="/recruiter/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
        >
          <ArrowLeftIcon className="size-4" />
          Quay lại danh sách tin
        </Link>
        <Alert type="error" message="Đường dẫn tin tuyển dụng không hợp lệ." />
      </div>
    );
  }

  if (jobQuery.isPending && numericId !== null) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-72 w-full rounded-panel" />
      </div>
    );
  }

  if (jobQuery.error) {
    return (
      <div className="space-y-4">
        <Link
          to="/recruiter/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
        >
          <ArrowLeftIcon className="size-4" />
          Quay lại danh sách tin
        </Link>
        <Alert type="error" message={jobQuery.error.message} />
      </div>
    );
  }

  return (
    <JobEditorForm
      key={numericId ?? 'new-job'}
      job={jobQuery.data ?? null}
      categories={categoriesQuery.data ?? []}
      companyVerified={companyVerified}
      hasCompany={hasCompany}
      companyLoading={companyQuery.isPending}
      companyError={companyError}
      routeNotice={state.notice ?? null}
      routeError={state.error ?? null}
    />
  );
}
