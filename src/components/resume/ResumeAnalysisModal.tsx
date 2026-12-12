import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { SkillPicker } from '@/components/common/SkillPicker';
import { resumeApi, resumeKeys } from '@/services/resumeApi';
import type { ApiErrorResponse } from '@/types/api';
import type { ResumeAnalysisResponse, ResumeResponse } from '@/types/resume';
import type { SelectedSkill } from '@/types/job';

interface ResumeAnalysisModalProps {
  open: boolean;
  onClose: () => void;
  resume: ResumeResponse | null;
}

const SKIP_KEYS = new Set(['schemaVersion', 'skills']);

const KEY_LABELS: Record<string, string> = {
  summary: 'Tóm tắt chuyên môn',
  professionalSummary: 'Tóm tắt chuyên môn',
  professional_summary: 'Tóm tắt chuyên môn',
  totalYearsExperience: 'Số năm kinh nghiệm',
  total_experience_years: 'Số năm kinh nghiệm',
  education: 'Học vấn',
  educations: 'Học vấn',
  experience: 'Kinh nghiệm làm việc',
  experiences: 'Kinh nghiệm làm việc',
  workExperience: 'Kinh nghiệm làm việc',
  work_experience: 'Kinh nghiệm làm việc',
  projects: 'Dự án',
  languages: 'Ngoại ngữ',
  certifications: 'Chứng chỉ',
  certificates: 'Chứng chỉ',
  contact: 'Thông tin liên hệ',
  schoolName: 'Trường',
  school_name: 'Trường',
  degree: 'Bằng cấp',
  fieldOfStudy: 'Chuyên ngành',
  field_of_study: 'Chuyên ngành',
  startDate: 'Từ',
  start_date: 'Từ',
  endDate: 'Đến',
  end_date: 'Đến',
  company: 'Công ty',
  companyName: 'Công ty',
  company_name: 'Công ty',
  position: 'Vị trí',
  title: 'Vị trí',
  description: 'Mô tả',
  name: 'Tên',
  level: 'Trình độ',
  language: 'Ngôn ngữ',
  issuer: 'Đơn vị cấp',
};

const labelOf = (key: string): string => {
  if (KEY_LABELS[key]) return KEY_LABELS[key];
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (char) => char.toUpperCase());
};

const isPrimitive = (value: unknown): value is string | number | boolean =>
  typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';

function ValueBlock({ value, depth }: { value: unknown; depth: number }) {
  if (value === null || value === undefined || value === '') return null;

  if (isPrimitive(value)) {
    return (
      <span className="text-[13px] leading-6 text-ink">
        {typeof value === 'boolean' ? (value ? 'Có' : 'Không') : String(value)}
      </span>
    );
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return null;
    if (value.every(isPrimitive)) {
      return (
        <div className="flex flex-wrap gap-1.5">
          {value.map((item, index) => (
            <span
              key={`${String(item)}-${index}`}
              className="rounded-full bg-surface-muted px-2.5 py-[3px] text-[12px] font-medium text-ink"
            >
              {String(item)}
            </span>
          ))}
        </div>
      );
    }
    if (depth >= 2) {
      return (
        <span className="break-all text-[12px] text-muted">{JSON.stringify(value)}</span>
      );
    }
    return (
      <div className="space-y-2">
        {value.map((entry, index) =>
          entry && typeof entry === 'object' && !Array.isArray(entry) ? (
            <div key={index} className="rounded-control border border-line bg-surface-muted/50 p-2.5">
              <ObjectEntries data={entry as Record<string, unknown>} depth={depth + 1} />
            </div>
          ) : (
            <span key={index} className="block text-[13px] text-ink">
              {String(entry)}
            </span>
          ),
        )}
      </div>
    );
  }

  if (typeof value === 'object') {
    if (depth >= 2) {
      return <span className="break-all text-[12px] text-muted">{JSON.stringify(value)}</span>;
    }
    return <ObjectEntries data={value as Record<string, unknown>} depth={depth + 1} />;
  }

  return null;
}

function ObjectEntries({ data, depth }: { data: Record<string, unknown>; depth: number }) {
  const entries = Object.entries(data).filter(
    ([key, value]) => !SKIP_KEYS.has(key) && value !== null && value !== undefined && value !== '',
  );

  if (entries.length === 0) return null;

  return (
    <dl className="space-y-2">
      {entries.map(([key, value]) => (
        <div key={key} className="grid grid-cols-1 gap-0.5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-3">
          <dt className="text-[12px] font-medium text-muted">{labelOf(key)}</dt>
          <dd className="min-w-0">
            <ValueBlock value={value} depth={depth} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function AnalysisContent({ analysis }: { analysis: ResumeAnalysisResponse }) {
  const confidencePercent =
    analysis.confidence === null ? null : Math.round(analysis.confidence * 100);
  const extractedData = analysis.extractedData ?? {};
  const extractedEntries = Object.entries(extractedData).filter(
    ([key, value]) => !SKIP_KEYS.has(key) && value !== null && value !== undefined,
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-panel border border-line bg-surface-muted/50 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
            Độ tin cậy phân tích
          </p>
          {confidencePercent === null ? (
            <p className="mt-1 text-sm text-muted">Không có dữ liệu</p>
          ) : (
            <>
              <p className="mt-1 text-2xl font-bold text-primary tabular-nums">
                {confidencePercent}%
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(confidencePercent, 100)}%` }}
                />
              </div>
            </>
          )}
        </div>
        <div className="rounded-panel border border-line bg-surface-muted/50 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
            Mô hình phân tích
          </p>
          <p className="mt-1 text-sm font-semibold text-ink">
            {analysis.model ? analysis.model.name : 'Không xác định'}
          </p>
          {analysis.model && (
            <p className="text-[12px] text-muted">Phiên bản {analysis.model.version}</p>
          )}
          <p className="mt-1 text-[11px] text-muted">
            Phân tích lúc {new Date(analysis.analyzedAt).toLocaleString('vi-VN')}
          </p>
        </div>
      </div>

      {extractedEntries.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-ink-strong">Thông tin AI bóc tách</h3>
          <div className="mt-2 rounded-panel border border-line p-3.5">
            <ObjectEntries data={extractedData} depth={0} />
          </div>
        </section>
      )}
    </div>
  );
}

export function ResumeAnalysisModal({ open, onClose, resume }: ResumeAnalysisModalProps) {
  const queryClient = useQueryClient();
  const [editingSkills, setEditingSkills] = useState(false);
  const [draftSkills, setDraftSkills] = useState<SelectedSkill[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const analysisQuery = useQuery({
    queryKey: resumeKeys.analysis(resume?.id ?? 0),
    queryFn: () => resumeApi.getAnalysis(resume?.id as number),
    enabled: open && resume !== null,
    retry: false,
  });

  const saveSkills = useMutation({
    mutationFn: () =>
      resumeApi.updateSkills(
        resume?.id as number,
        draftSkills.map((skill) => skill.skillId),
      ),
    onSuccess: async (analysis) => {
      setEditingSkills(false);
      setNotice('Đã cập nhật kỹ năng cho CV.');
      setDraftSkills(
        analysis.skills.map((skill) => ({ skillId: skill.skillId, name: skill.name })),
      );
      queryClient.setQueryData(resumeKeys.analysis(resume?.id ?? 0), analysis);
      await queryClient.invalidateQueries({ queryKey: resumeKeys.lists() });
    },
  });

  const analysisError = analysisQuery.error;

  const errorMessage = isAxiosError<ApiErrorResponse>(analysisError)
    ? analysisError.response?.data?.message ?? 'CV chưa sẵn sàng để phân tích.'
    : analysisError?.message;

  const handleClose = () => {
    setEditingSkills(false);
    setDraftSkills([]);
    setNotice(null);
    saveSkills.reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Kết quả phân tích CV bằng AI"
      description={resume?.originalFilename}
      size="lg"
      footer={
        <div className="flex justify-end">
          <Button variant="outline" onClick={handleClose}>
            Đóng
          </Button>
        </div>
      }
    >
      {analysisQuery.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-20 w-full rounded-panel" />
          <Skeleton className="h-24 w-full rounded-panel" />
          <Skeleton className="h-28 w-full rounded-panel" />
        </div>
      ) : analysisQuery.error ? (
        <Alert
          type="error"
          title="Chưa thể xem phân tích"
          message={errorMessage ?? 'Vui lòng thử lại sau.'}
        />
      ) : analysisQuery.data ? (
        <div className="space-y-5">
          {notice && <Alert type="success" message={notice} />}
          {saveSkills.error && (
            <Alert type="error" message={saveSkills.error.message} />
          )}

          <AnalysisContent analysis={analysisQuery.data} />

          <section className="border-t border-line pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-ink-strong">Kỹ năng được ghi nhận</h3>
              {!editingSkills ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    setNotice(null);
                    setDraftSkills(
                      analysisQuery.data.skills.map((skill) => ({
                        skillId: skill.skillId,
                        name: skill.name,
                      })),
                    );
                    setEditingSkills(true);
                  }}
                >
                  Chỉnh sửa kỹ năng
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingSkills(false);
                      setDraftSkills(
                        analysisQuery.data?.skills.map((skill) => ({
                          skillId: skill.skillId,
                          name: skill.name,
                        })) ?? [],
                      );
                    }}
                  >
                    Hủy
                  </Button>
                  <Button
                    size="sm"
                    isLoading={saveSkills.isPending}
                    onClick={() => saveSkills.mutate()}
                  >
                    Lưu kỹ năng
                  </Button>
                </div>
              )}
            </div>

            {editingSkills ? (
              <div className="mt-3">
                <SkillPicker
                  selected={draftSkills}
                  onChange={setDraftSkills}
                  max={50}
                  label="Kỹ năng của CV"
                  hint="Thêm hoặc bỏ kỹ năng để AI đối sánh chính xác hơn."
                />
              </div>
            ) : analysisQuery.data.skills.length === 0 ? (
              <p className="mt-2 text-[13px] text-muted">
                AI chưa trích xuất được kỹ năng nào. Bạn có thể thêm thủ công.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {analysisQuery.data.skills.map((skill) => (
                  <span
                    key={skill.skillId}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-soft px-3 py-1 text-[12px] font-semibold text-primary"
                  >
                    {skill.name}
                    {skill.confidence !== null ? (
                      <Badge variant="primary" className="bg-white/70 px-1.5 text-[10px]">
                        {Math.round(skill.confidence * 100)}%
                      </Badge>
                    ) : (
                      <span className="text-[10px] font-medium text-primary/70">Tự thêm</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </Modal>
  );
}
