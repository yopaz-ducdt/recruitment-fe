import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { SkillPicker } from '@/components/common/SkillPicker';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { ArrowLeftIcon } from '@/components/jobs/icons';
import { SparkIcon } from '@/components/admin/AdminIcons';
import { FormSection, Segmented } from '@/components/recruiter/FormSection';
import { PublishJobModal } from '@/components/recruiter/PublishJobModal';
import { useRecruiterProfile } from '@/hooks/useRecruiterProfile';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import { recruiterJobApi, recruiterJobKeys } from '@/services/recruiterJobApi';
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
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORKPLACE_TYPE_LABELS,
  formatDateTime,
  formatExperience,
  formatSalary,
} from '@/utils/jobFormat';
import { patchRecruiterJobStatus } from '@/utils/dashboardCounts';
import { extractApiErrors } from '@/utils/validation';

const EMPLOYMENT_ORDER: EmploymentType[] = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE'];
const EXPERIENCE_ORDER: ExperienceLevel[] = ['NO_EXPERIENCE', 'JUNIOR', 'MIDDLE', 'SENIOR', 'LEAD', 'MANAGER'];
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
  nodes.flatMap((node) => [{ id: node.id, name: node.name, depth }, ...flattenCategories(node.children, depth + 1)]);

const toNumberOrNull = (value: string): number | null => (value.trim() === '' ? null : Number(value));

interface JobEditorFormProps {
  job: RecruiterJob | null;
  categories: CategoryTreeNode[];
  routeNotice?: string | null;
  routeError?: string | null;
}

function JobEditorForm({ job, categories, routeNotice, routeError }: JobEditorFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { company, noCompany, query: profileQuery } = useRecruiterProfile();
  const hasCompany = company !== null;
  const companyVerified = company?.status === 'VERIFIED';

  const [title, setTitle] = useState(job?.title ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(job?.category?.id ?? null);
  const [employmentType, setEmploymentType] = useState<EmploymentType>(job?.employmentType ?? 'FULL_TIME');
  const [workplaceType, setWorkplaceType] = useState<WorkplaceType>(job?.workplaceType ?? 'ONSITE');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | ''>(
    job ? (job.experienceLevel ?? '') : 'JUNIOR',
  );
  const [minExperienceMonths, setMinExperienceMonths] = useState(String(job?.minExperienceMonths ?? 0));
  const [location, setLocation] = useState(job?.location ?? '');
  const [openings, setOpenings] = useState(String(job?.openings ?? 1));
  const [salaryMin, setSalaryMin] = useState(job?.salaryMin == null ? '' : String(job.salaryMin));
  const [salaryMax, setSalaryMax] = useState(job?.salaryMax == null ? '' : String(job.salaryMax));
  const [salaryCurrency, setSalaryCurrency] = useState<'VND' | 'USD'>(job?.salaryCurrency === 'USD' ? 'USD' : 'VND');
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
  const [publishOpen, setPublishOpen] = useState(false);

  const readOnly = job !== null && job.status !== 'DRAFT' && job.status !== 'PAUSED';
  const flatCategories = flattenCategories(categories);
  const requiredCount = skills.filter((skill) => skill.isRequired).length;

  const buildPayload = (): JobRequest => ({
    title: title.trim(),
    description: description.trim(),
    requirements: requirements.trim(),
    benefits: benefits.trim(),
    employmentType,
    workplaceType,
    experienceLevel: experienceLevel === '' ? null : experienceLevel,
    minExperienceMonths: Number(minExperienceMonths) || 0,
    salaryMin: toNumberOrNull(salaryMin),
    salaryMax: toNumberOrNull(salaryMax),
    salaryCurrency,
    location: location.trim(),
    openings: Number(openings) || 1,
    categoryId,
  });

  const buildSkills = (): JobSkillInput[] =>
    skills.map((skill) => ({ skillId: skill.skillId, isRequired: skill.isRequired, weight: Number(skill.weight) || 1 }));

  const invalidate = () => queryClient.invalidateQueries({ queryKey: recruiterJobKeys.all });

  const publishJob = useMutation({
    mutationFn: ({ id, expiresAt }: { id: number; expiresAt: string | null }) =>
      recruiterJobApi.changeStatus(id, { action: 'PUBLISH', expiresAt }),
    onSuccess: async (published) => {
      patchRecruiterJobStatus(queryClient, published, job?.status ?? 'DRAFT');
      await invalidate();
      navigate('/recruiter/jobs', { replace: true });
    },
    onError: (error, variables) => {
      setPublishOpen(false);
      navigate(`/recruiter/jobs/${variables.id}/edit`, {
        replace: true,
        state: {
          error: `Đã lưu tin nhưng chưa đăng được: ${extractApiErrors(error).generalError ?? 'lỗi không xác định'}`,
        },
      });
    },
  });

  const saveJob = useMutation({
    mutationFn: async ({ publishAt }: { publishAt?: string | null }) => {
      const payload = buildPayload();
      const saved = job ? await recruiterJobApi.update(job.id, payload) : await recruiterJobApi.create(payload);
      await recruiterJobApi.updateSkills(saved.id, buildSkills());
      return { saved, publishAt };
    },
    onSuccess: async ({ saved, publishAt }) => {
      if (!job) patchRecruiterJobStatus(queryClient, saved, null);
      await invalidate();
      if (publishAt !== undefined) {
        publishJob.mutate({ id: saved.id, expiresAt: publishAt });
        return;
      }
      if (!job) {
        navigate(`/recruiter/jobs/${saved.id}/edit`, {
          replace: true,
          state: { notice: 'Đã lưu tin ở trạng thái bản nháp.' },
        });
        return;
      }
      setNotice('Đã lưu thay đổi.');
    },
    onError: () => setPublishOpen(false),
  });

  const saveError = saveJob.error ? extractApiErrors(saveJob.error) : null;
  const serverFieldErrors = saveError?.fieldErrors ?? {};
  const errorOf = (field: string): string | undefined => fieldErrors[field] ?? serverFieldErrors[field];

  const validate = (publish: boolean): Record<string, string> => {
    const errors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 5) errors.title = 'Tiêu đề phải có ít nhất 5 ký tự.';
    else if (trimmedTitle.length > 200) errors.title = 'Tiêu đề tối đa 200 ký tự.';
    if (!description.trim()) errors.description = 'Mô tả công việc không được để trống.';
    else if (description.length > 10000) errors.description = 'Mô tả công việc tối đa 10000 ký tự.';
    if (requirements.length > 10000) errors.requirements = 'Yêu cầu tối đa 10000 ký tự.';
    if (benefits.length > 5000) errors.benefits = 'Quyền lợi tối đa 5000 ký tự.';
    if (location.length > 250) errors.location = 'Địa điểm tối đa 250 ký tự.';
    const openingsValue = Number(openings);
    if (!Number.isInteger(openingsValue) || openingsValue < 1 || openingsValue > 1000) {
      errors.openings = 'Số lượng tuyển từ 1 đến 1000.';
    }
    const monthsValue = Number(minExperienceMonths);
    if (!Number.isInteger(monthsValue) || monthsValue < 0 || monthsValue > 600) {
      errors.minExperienceMonths = 'Số tháng kinh nghiệm từ 0 đến 600.';
    }
    const min = toNumberOrNull(salaryMin);
    const max = toNumberOrNull(salaryMax);
    if (min !== null && (Number.isNaN(min) || min < 0)) errors.salaryMin = 'Mức lương tối thiểu không hợp lệ.';
    if (max !== null && (Number.isNaN(max) || max < 0)) errors.salaryMax = 'Mức lương tối đa không hợp lệ.';
    if (min !== null && max !== null && min > max) errors.salaryMax = 'Lương tối đa phải lớn hơn hoặc bằng tối thiểu.';
    if (skills.length > MAX_SKILLS) errors.skills = `Mỗi tin tối đa ${MAX_SKILLS} kỹ năng.`;
    if (
      skills.some((skill) => {
        const weight = Number(skill.weight);
        return Number.isNaN(weight) || weight < 0.1 || weight > 10;
      })
    ) {
      errors.skills = 'Trọng số kỹ năng phải từ 0.1 đến 10.';
    }
    if (publish && requiredCount === 0) errors.skills = 'Cần ít nhất một kỹ năng bắt buộc trước khi đăng tin.';
    return errors;
  };

  const check = (publish: boolean): boolean => {
    const errors = validate(publish);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setNotice(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }
    return true;
  };

  const handleSaveDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (check(false)) saveJob.mutate({});
  };

  const updateSkill = (skillId: number, patch: Partial<SkillDraft>) =>
    setSkills((current) => current.map((skill) => (skill.skillId === skillId ? { ...skill, ...patch } : skill)));

  const checklist = [
    { done: title.trim().length >= 5, label: 'Tiêu đề rõ ràng (từ 5 ký tự)' },
    { done: description.trim().length > 0, label: 'Có mô tả công việc' },
    { done: requiredCount > 0, label: 'Có ít nhất 1 kỹ năng bắt buộc' },
    { done: location.trim().length > 0, label: 'Có địa điểm làm việc' },
    { done: salaryMin.trim() !== '' || salaryMax.trim() !== '', label: 'Có mức lương (tin có lương được xem nhiều hơn)' },
    { done: categoryId !== null, label: 'Đã chọn danh mục nghề' },
  ];
  const doneCount = checklist.filter((item) => item.done).length;
  const busy = saveJob.isPending || publishJob.isPending;
  const disabledActions = readOnly || profileQuery.isPending || !hasCompany || busy;

  const previewSalary = (() => {
    const min = toNumberOrNull(salaryMin);
    const max = toNumberOrNull(salaryMax);
    return formatSalary(
      min !== null && !Number.isNaN(min) ? min : null,
      max !== null && !Number.isNaN(max) ? max : null,
      salaryCurrency,
    );
  })();

  return (
    <div className="space-y-5 pb-24">
      <Link
        to="/recruiter/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
      >
        <ArrowLeftIcon className="size-4" />
        Danh sách tin
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink-strong">
              {job ? 'Sửa tin tuyển dụng' : 'Đăng tin tuyển dụng'}
            </h1>
            {job && <JobStatusBadge status={job.status} />}
          </div>
          <p className="mt-1 text-sm text-muted">
            {job ? `Cập nhật lần cuối ${formatDateTime(job.updatedAt)}` : 'Tin mới được lưu ở dạng bản nháp cho đến khi bạn đăng.'}
          </p>
        </div>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {routeError && <Alert type="error" message={routeError} />}
      {saveError?.generalError && <Alert type="error" message={saveError.generalError} />}
      {Object.keys(fieldErrors).length > 0 && (
        <Alert type="error" message="Một số mục chưa hợp lệ, xem thông báo dưới từng ô." />
      )}
      {noCompany && (
        <Alert
          type="warning"
          title="Bạn chưa thuộc công ty nào"
          message="Cần đăng ký công ty hoặc tham gia công ty đã xác minh trước khi đăng tin."
        />
      )}
      {hasCompany && !companyVerified && (
        <Alert
          type="info"
          message="Công ty chưa được xác minh. Bạn vẫn lưu được bản nháp, nhưng chỉ đăng được khi công ty đã xác minh."
        />
      )}
      {readOnly && (
        <Alert
          type="warning"
          message="Tin đang tuyển, hết hạn hoặc đã đóng nên không sửa được nội dung. Tạm dừng tin ở trang danh sách nếu muốn sửa."
        />
      )}

      <form id="job-form" onSubmit={handleSaveDraft} noValidate>
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <fieldset disabled={readOnly || busy} className="min-w-0 space-y-5">
            <FormSection step={1} title="Thông tin chung" description="Ứng viên thấy những thông tin này đầu tiên.">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Tiêu đề tin"
                    required
                    maxLength={200}
                    value={title}
                    error={errorOf('title')}
                    hint={`${title.trim().length}/200 ký tự`}
                    placeholder="VD: Lập trình viên Java Backend (Spring Boot)"
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </div>
                <Select
                  label="Danh mục nghề"
                  value={categoryId === null ? '' : String(categoryId)}
                  onChange={(event) => setCategoryId(event.target.value === '' ? null : Number(event.target.value))}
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
                  error={errorOf('location')}
                  placeholder="VD: Hà Nội"
                  onChange={(event) => setLocation(event.target.value)}
                />
                <Input
                  label="Số lượng tuyển"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={openings}
                  error={errorOf('openings')}
                  onChange={(event) => setOpenings(event.target.value)}
                />
              </div>
            </FormSection>

            <FormSection step={2} title="Hình thức và kinh nghiệm">
              <div className="space-y-5">
                <Segmented
                  label="Hình thức làm việc"
                  value={employmentType}
                  onChange={setEmploymentType}
                  options={EMPLOYMENT_ORDER.map((value) => ({ value, label: EMPLOYMENT_TYPE_LABELS[value] }))}
                />
                <Segmented
                  label="Nơi làm việc"
                  value={workplaceType}
                  onChange={setWorkplaceType}
                  options={WORKPLACE_ORDER.map((value) => ({ value, label: WORKPLACE_TYPE_LABELS[value] }))}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select
                    label="Cấp bậc"
                    value={experienceLevel}
                    onChange={(event) =>
                      setExperienceLevel(event.target.value === '' ? '' : (event.target.value as ExperienceLevel))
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
                    label="Kinh nghiệm tối thiểu (tháng)"
                    type="number"
                    min={0}
                    max={600}
                    step={1}
                    value={minExperienceMonths}
                    error={errorOf('minExperienceMonths')}
                    hint={formatExperience(Number(minExperienceMonths) || 0)}
                    onChange={(event) => setMinExperienceMonths(event.target.value)}
                  />
                </div>
              </div>
            </FormSection>

            <FormSection
              step={3}
              title="Mức lương"
              description="Để trống cả hai ô nếu lương thỏa thuận."
              aside={<span className="text-sm font-semibold whitespace-nowrap text-primary">{previewSalary}</span>}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
                <Input
                  label="Từ"
                  type="number"
                  min={0}
                  step={salaryCurrency === 'VND' ? 500000 : 100}
                  inputMode="numeric"
                  value={salaryMin}
                  error={errorOf('salaryMin')}
                  placeholder={salaryCurrency === 'VND' ? '15000000' : '1000'}
                  onChange={(event) => setSalaryMin(event.target.value)}
                />
                <Input
                  label="Đến"
                  type="number"
                  min={0}
                  step={salaryCurrency === 'VND' ? 500000 : 100}
                  inputMode="numeric"
                  value={salaryMax}
                  error={errorOf('salaryMax')}
                  placeholder={salaryCurrency === 'VND' ? '25000000' : '2000'}
                  onChange={(event) => setSalaryMax(event.target.value)}
                />
                <Segmented
                  label="Đơn vị"
                  value={salaryCurrency}
                  onChange={setSalaryCurrency}
                  options={[
                    { value: 'VND', label: 'VND' },
                    { value: 'USD', label: 'USD' },
                  ]}
                />
              </div>
            </FormSection>

            <FormSection step={4} title="Nội dung tin" description="Viết mỗi ý một dòng để ứng viên dễ đọc.">
              <div className="space-y-4">
                <Textarea
                  label="Mô tả công việc"
                  required
                  rows={8}
                  maxLength={10000}
                  value={description}
                  error={errorOf('description')}
                  hint={`${description.length}/10000 ký tự`}
                  placeholder="Vai trò, đội ngũ, phạm vi công việc..."
                  onChange={(event) => setDescription(event.target.value)}
                />
                <Textarea
                  label="Yêu cầu ứng viên"
                  rows={6}
                  maxLength={10000}
                  value={requirements}
                  error={errorOf('requirements')}
                  placeholder="VD: 2+ năm kinh nghiệm Java, hiểu REST API..."
                  onChange={(event) => setRequirements(event.target.value)}
                />
                <Textarea
                  label="Quyền lợi"
                  rows={5}
                  maxLength={5000}
                  value={benefits}
                  error={errorOf('benefits')}
                  placeholder="VD: Lương tháng 13, bảo hiểm sức khỏe..."
                  onChange={(event) => setBenefits(event.target.value)}
                />
              </div>
            </FormSection>

            <FormSection
              step={5}
              title="Kỹ năng yêu cầu"
              description="AI dùng kỹ năng để tính điểm khớp với CV. Kỹ năng bắt buộc có trọng số 1, kỹ năng ưu tiên tính một nửa."
              aside={
                <span className="text-xs whitespace-nowrap text-muted tabular-nums">
                  {skills.length}/{MAX_SKILLS} · {requiredCount} bắt buộc
                </span>
              }
            >
              <SkillPicker
                selected={skills.map(({ skillId, name }) => ({ skillId, name }))}
                onChange={(next: SelectedSkill[]) => {
                  const added = next.find((skill) => !skills.some((item) => item.skillId === skill.skillId));
                  if (added) {
                    setSkills((current) => [
                      ...current,
                      { skillId: added.skillId, name: added.name, isRequired: true, weight: '1' },
                    ]);
                    return;
                  }
                  const removed = skills.find((skill) => !next.some((item) => item.skillId === skill.skillId));
                  if (removed) setSkills((current) => current.filter((skill) => skill.skillId !== removed.skillId));
                }}
                max={MAX_SKILLS}
                label="Thêm kỹ năng từ từ điển"
                hint={errorOf('skills') ?? 'Tối đa 20 kỹ năng.'}
              />

              {skills.length > 0 && (
                <div className="mt-4 overflow-hidden rounded-panel border border-line">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-3 bg-surface-muted/70 px-3 py-2 text-xs font-semibold tracking-wide text-muted uppercase">
                    <span>Kỹ năng</span>
                    <span>Mức độ</span>
                    <span className="w-20 text-right">Trọng số</span>
                  </div>
                  <ul className="divide-y divide-line">
                    {skills.map((skill) => (
                      <li key={skill.skillId} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 px-3 py-2">
                        <span className="truncate text-sm font-medium text-ink-strong">{skill.name}</span>
                        <div className="flex overflow-hidden rounded-control border border-line text-xs font-semibold">
                          {[
                            { value: true, label: 'Bắt buộc' },
                            { value: false, label: 'Ưu tiên' },
                          ].map((option) => (
                            <button
                              key={option.label}
                              type="button"
                              aria-pressed={skill.isRequired === option.value}
                              onClick={() => updateSkill(skill.skillId, { isRequired: option.value })}
                              className={`px-2.5 py-1.5 transition-colors ${
                                skill.isRequired === option.value
                                  ? option.value
                                    ? 'bg-primary text-white'
                                    : 'bg-ink-strong text-white'
                                  : 'bg-surface text-muted hover:text-ink'
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                        <input
                          type="number"
                          min={0.1}
                          max={10}
                          step={0.1}
                          value={skill.weight}
                          aria-label={`Trọng số ${skill.name}`}
                          onChange={(event) => updateSkill(skill.skillId, { weight: event.target.value })}
                          className="h-8 w-20 rounded-control border border-line bg-surface px-2 text-right text-sm text-ink tabular-nums outline-none focus:border-primary"
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </FormSection>
          </fieldset>

          <aside className="space-y-4 xl:sticky xl:top-24">
            <section className="rounded-panel border border-line bg-surface p-5 shadow-panel">
              <p className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Ứng viên sẽ thấy</p>
              <div className="flex gap-3">
                {company?.logoUrl ? (
                  <img src={company.logoUrl} alt="" className="size-12 shrink-0 rounded-panel object-contain" />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-panel bg-primary-soft text-lg font-bold text-primary uppercase">
                    {company?.name.charAt(0) ?? 'D'}
                  </span>
                )}
                <div className="min-w-0">
                  <p className={`line-clamp-2 font-semibold ${title.trim() ? 'text-ink-strong' : 'text-muted-light'}`}>
                    {title.trim() || 'Tiêu đề tin tuyển dụng'}
                  </p>
                  <p className="truncate text-[13px] text-muted">{company?.name ?? 'Tên công ty'}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                <span className="rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-primary">{previewSalary}</span>
                <span className="rounded-full bg-surface-muted px-2.5 py-1 text-ink">{location.trim() || 'Địa điểm'}</span>
                <span className="rounded-full bg-surface-muted px-2.5 py-1 text-ink">{EMPLOYMENT_TYPE_LABELS[employmentType]}</span>
                <span className="rounded-full bg-surface-muted px-2.5 py-1 text-ink">{WORKPLACE_TYPE_LABELS[workplaceType]}</span>
                {skills.slice(0, 3).map((skill) => (
                  <span
                    key={skill.skillId}
                    className={`rounded-full bg-surface-muted px-2.5 py-1 text-ink ${skill.isRequired ? 'font-semibold' : ''}`}
                  >
                    {skill.name}
                  </span>
                ))}
                {skills.length > 3 && <span className="px-1 py-1 text-muted">+{skills.length - 3}</span>}
              </div>
            </section>

            <section className="rounded-panel border border-line bg-surface p-5 shadow-panel">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">Mức độ hoàn thiện</p>
                <span className="text-sm font-bold text-ink-strong tabular-nums">
                  {doneCount}/{checklist.length}
                </span>
              </div>
              <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${(doneCount / checklist.length) * 100}%` }}
                />
              </div>
              <ul className="space-y-2">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-start gap-2 text-[13px]">
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        item.done ? 'bg-primary text-white' : 'border border-line text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                    <span className={item.done ? 'text-ink' : 'text-muted'}>{item.label}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="flex gap-3 rounded-panel border border-primary/20 bg-primary-soft p-4 text-[13px] leading-5 text-ink">
              <SparkIcon className="size-5 shrink-0 text-primary" />
              <p>
                Sau khi đăng, AI đối sánh tin với CV ứng viên trong vài phút. Ứng viên phù hợp xuất hiện ở tab
                "Ứng viên tiềm năng" của trang Ứng viên.
              </p>
            </section>
          </aside>
        </div>
      </form>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur-sm lg:left-64">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <p className="hidden text-xs text-muted sm:block">
            Đăng tin cần công ty đã xác minh và ít nhất một kỹ năng bắt buộc.
          </p>
          <div className="flex flex-1 justify-end gap-2 sm:flex-none">
            <Button
              type="submit"
              form="job-form"
              variant="outline"
              isLoading={saveJob.isPending && saveJob.variables?.publishAt === undefined}
              disabled={disabledActions}
            >
              Lưu nháp
            </Button>
            <Button
              type="button"
              disabled={disabledActions || !companyVerified}
              title={!companyVerified ? 'Công ty cần được xác minh trước khi đăng tin' : undefined}
              onClick={() => {
                if (check(true)) setPublishOpen(true);
              }}
            >
              Lưu và đăng tin
            </Button>
          </div>
        </div>
      </div>

      {publishOpen && (
        <PublishJobModal
          open
          title={title.trim()}
          isPending={busy}
          confirmLabel="Lưu và đăng"
          onClose={() => setPublishOpen(false)}
          onConfirm={(expiresAt) => saveJob.mutate({ publishAt: expiresAt })}
        />
      )}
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

  const backLink = (
    <Link
      to="/recruiter/jobs"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary"
    >
      <ArrowLeftIcon className="size-4" />
      Danh sách tin
    </Link>
  );

  if (invalidId) {
    return (
      <div className="space-y-4">
        {backLink}
        <Alert type="error" message="Đường dẫn tin tuyển dụng không hợp lệ." />
      </div>
    );
  }

  if (jobQuery.isPending && numericId !== null) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-96 w-full rounded-panel" />
          <Skeleton className="h-64 w-full rounded-panel" />
        </div>
      </div>
    );
  }

  if (jobQuery.error) {
    return (
      <div className="space-y-4">
        {backLink}
        <Alert type="error" message={jobQuery.error.message} />
      </div>
    );
  }

  return (
    <JobEditorForm
      key={`${numericId ?? 'new-job'}-${state.error ?? ''}`}
      job={jobQuery.data ?? null}
      categories={categoriesQuery.data ?? []}
      routeNotice={state.notice ?? null}
      routeError={state.error ?? null}
    />
  );
}
