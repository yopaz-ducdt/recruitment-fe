import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { CandidatePageHeader } from '@/components/candidate/CandidatePageHeader';
import { CandidateSidebarCard } from '@/components/candidate/CandidateSidebarCard';
import { ResumeAnalysisModal } from '@/components/resume/ResumeAnalysisModal';
import { candidateApi, candidateKeys } from '@/services/candidateApi';
import { resumeApi, resumeKeys } from '@/services/resumeApi';
import { extractApiErrors } from '@/utils/validation';
import {
  PARSE_STATUS_META,
  RESUME_KIND_LABEL,
  formatFileSize,
  formatUploadDate,
  resumeFileKind,
  validateResumeFile,
} from '@/utils/resumeFormat';
import type { ResumeResponse } from '@/types/resume';

function FileKindBadge({ resume }: { resume: ResumeResponse }) {
  const kind = resumeFileKind(resume.contentType, resume.originalFilename);
  const tone =
    kind === 'pdf'
      ? 'bg-danger-soft text-danger'
      : kind === 'docx'
        ? 'bg-[#e8f3ff] text-[#0b6bcb]'
        : 'bg-surface-muted text-muted';

  return (
    <span
      className={`flex size-12 shrink-0 items-center justify-center rounded-[10px] border border-[#ececec] text-[11px] font-bold ${tone}`}
    >
      {RESUME_KIND_LABEL[kind]}
    </span>
  );
}

function UploadDropzone({
  isUploading,
  progress,
  onPick,
}: {
  isUploading: boolean;
  progress: number | null;
  onPick: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (isUploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) onPick(file);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!isUploading) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-panel border-2 border-dashed p-5 text-center transition-colors sm:p-6 ${
        dragging ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
      } ${isUploading ? 'opacity-70' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        id="resume-upload"
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) onPick(file);
        }}
        disabled={isUploading}
      />

      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
        <svg viewBox="0 0 24 24" fill="none" className="size-7" aria-hidden="true">
          <path
            d="M12 16V5m0 0-4 4m4-4 4 4M5 15v2.5A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <p className="mt-3 text-sm font-semibold text-ink-strong">
        Kéo thả CV vào đây hoặc chọn file
      </p>
      <p className="mt-1 text-[12px] text-muted">
        Hỗ trợ PDF, DOCX · dung lượng và số lượng theo cấu hình hệ thống
      </p>

      <Button
        className="mt-3 rounded-full px-5"
        variant="outline"
        size="sm"
        isLoading={isUploading}
        onClick={() => inputRef.current?.click()}
      >
        + Chọn CV từ máy tính
      </Button>

      {progress !== null && (
        <div className="mx-auto mt-4 max-w-xs">
          <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-1.5 text-[12px] text-muted tabular-nums">Đang tải lên... {progress}%</p>
        </div>
      )}
    </div>
  );
}

export function Resumes() {
  const queryClient = useQueryClient();
  const [fileError, setFileError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [analysisResume, setAnalysisResume] = useState<ResumeResponse | null>(null);

  const resumesQuery = useQuery({
    queryKey: resumeKeys.list(0, 20),
    queryFn: () => resumeApi.list(0, 20),
    refetchInterval: (query) =>
      query.state.data?.items.some(
        (resume) => resume.parseStatus === 'PENDING' || resume.parseStatus === 'PROCESSING',
      )
        ? 5000
        : false,
  });

  const profileQuery = useQuery({
    queryKey: candidateKeys.profile(),
    queryFn: candidateApi.getProfile,
    retry: false,
  });

  const preferencesQuery = useQuery({
    queryKey: candidateKeys.preferences(),
    queryFn: candidateApi.getPreferences,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: resumeKeys.lists() });
  };

  const upload = useMutation({
    mutationFn: (file: File) => resumeApi.upload(file, setProgress),
    onSuccess: async (result) => {
      setProgress(null);
      setNotice(
        result.duplicateOf === null
          ? 'Tải CV lên thành công. AI sẽ phân tích trong giây lát.'
          : 'Tải CV lên thành công. CV này trùng nội dung với một CV bạn đã tải trước đó.',
      );
      await invalidate();
    },
    onError: (error) => {
      setProgress(null);
      setFileError(extractApiErrors(error).generalError);
    },
  });

  const setDefault = useMutation({
    mutationFn: resumeApi.setDefault,
    onSuccess: async () => {
      setNotice('Đã đặt CV mặc định.');
      await invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: resumeApi.remove,
    onSuccess: async () => {
      setNotice('Đã xóa CV.');
      await invalidate();
    },
  });

  const openFile = useMutation({
    mutationFn: resumeApi.getFileLink,
    onSuccess: ({ url }) => {
      window.open(url, '_blank', 'noopener,noreferrer');
    },
  });

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handlePick = (file: File) => {
    setFileError(null);
    setNotice(null);
    const error = validateResumeFile(file);
    if (error) {
      setFileError(error);
      return;
    }
    upload.mutate(file);
  };

  const resumes = resumesQuery.data?.items ?? [];
  const processingCount = resumes.filter(
    (resume) => resume.parseStatus === 'PENDING' || resume.parseStatus === 'PROCESSING',
  ).length;

  return (
    <div className="space-y-5">
      <CandidatePageHeader
        title="CV của tôi"
        description="Tải lên và quản lý CV. CV mặc định sẽ được dùng khi bạn ứng tuyển."
      />

      {fileError && <Alert type="error" message={fileError} />}
      {notice && <Alert type="success" message={notice} />}
      {setDefault.error && <Alert type="error" message={setDefault.error.message} />}
      {remove.error && <Alert type="error" message={remove.error.message} />}
      {openFile.error && <Alert type="error" message={openFile.error.message} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <UploadDropzone
            isUploading={upload.isPending}
            progress={progress}
            onPick={handlePick}
          />

          {resumesQuery.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-panel" />
              <Skeleton className="h-24 w-full rounded-panel" />
            </div>
          ) : resumesQuery.error ? (
            <Alert type="error" message={resumesQuery.error.message} />
          ) : resumes.length === 0 ? (
            <div className="rounded-panel border border-dashed border-line bg-surface px-5 py-10 text-center">
              <p className="text-base font-semibold text-ink-strong">Bạn chưa có CV nào</p>
              <p className="mt-1 text-sm text-muted">
                Tải lên CV đầu tiên để bắt đầu ứng tuyển và nhận phân tích từ AI.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink-strong">
                  Danh sách CV
                  <span className="ml-1.5 text-[13px] font-normal text-muted tabular-nums">
                    ({resumes.length})
                  </span>
                </h2>
                {processingCount > 0 && (
                  <span className="flex items-center gap-1.5 text-[12px] text-muted">
                    <Spinner size="sm" />
                    AI đang xử lý {processingCount} CV
                  </span>
                )}
              </div>

              {resumes.map((resume) => {
                const parse = PARSE_STATUS_META[resume.parseStatus];
                const isActing =
                  (setDefault.isPending && setDefault.variables === resume.id) ||
                  (remove.isPending && remove.variables === resume.id) ||
                  (openFile.isPending && openFile.variables === resume.id);

                return (
                  <article
                    key={resume.id}
                    className={`flex flex-col gap-3 rounded-panel border bg-surface p-4 shadow-panel transition-colors sm:flex-row sm:items-center sm:justify-between ${
                      resume.isDefault ? 'border-primary/40' : 'border-line'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <FileKindBadge resume={resume} />
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-ink-strong">
                            {resume.originalFilename}
                          </span>
                          {resume.isDefault && <Badge variant="primary">CV mặc định</Badge>}
                          <Badge variant={parse.variant}>{parse.label}</Badge>
                        </div>
                        <p className="text-[12px] text-muted tabular-nums">
                          {formatFileSize(resume.sizeBytes)} · Tải lên {formatUploadDate(resume.createdAt)}
                        </p>
                        <p className="text-[12px] text-muted">{parse.hint}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {resume.parseStatus === 'DONE' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="rounded-full"
                          onClick={() => setAnalysisResume(resume)}
                          disabled={isActing}
                        >
                          Phân tích AI
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        onClick={() => openFile.mutate(resume.id)}
                        isLoading={openFile.isPending && openFile.variables === resume.id}
                        disabled={isActing}
                      >
                        Xem CV
                      </Button>
                      {!resume.isDefault && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-full"
                          onClick={() => setDefault.mutate(resume.id)}
                          isLoading={setDefault.isPending && setDefault.variables === resume.id}
                          disabled={isActing}
                        >
                          Đặt mặc định
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-full text-danger hover:bg-danger-soft"
                        onClick={() => remove.mutate(resume.id)}
                        isLoading={remove.isPending && remove.variables === resume.id}
                        disabled={isActing}
                      >
                        Xóa
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {openFile.isPending && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Spinner size="sm" /> Đang tạo liên kết xem CV (hết hạn sau 5 phút)...
            </p>
          )}
        </div>

        <aside className="lg:sticky lg:top-20">
          <CandidateSidebarCard
            profile={profileQuery.data ?? null}
            preferences={preferencesQuery.data ?? null}
          />
        </aside>
      </div>

      <ResumeAnalysisModal
        open={analysisResume !== null}
        resume={analysisResume}
        onClose={() => setAnalysisResume(null)}
      />
    </div>
  );
}
