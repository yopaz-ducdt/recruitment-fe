import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { SparkIcon } from '@/components/admin/AdminIcons';
import { CandidatePanel } from '@/components/candidate/CandidatePanel';
import { FileIcon } from '@/components/candidate/CandidateIcons';
import { ResumeAnalysisModal } from '@/components/resume/ResumeAnalysisModal';
import { resumeApi, resumeKeys } from '@/services/resumeApi';
import type { ResumeResponse } from '@/types/resume';
import {
  PARSE_STATUS_META,
  RESUME_KIND_LABEL,
  formatFileSize,
  formatUploadDate,
  resumeFileKind,
  validateResumeFile,
} from '@/utils/resumeFormat';
import { extractApiErrors } from '@/utils/validation';

const ACCEPT = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const KIND_STYLE: Record<string, string> = {
  pdf: 'from-[#fdecec] to-[#fff6f5] text-danger',
  docx: 'from-[#e8f3ff] to-[#f5f9ff] text-[#0b6bcb]',
};

function UploadTile({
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
      className={`flex min-h-64 flex-col items-center justify-center rounded-panel border-2 border-dashed p-5 text-center transition-colors ${
        dragging ? 'border-primary bg-primary-soft' : 'border-line bg-surface-muted/40 hover:border-primary/60'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        disabled={isUploading}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) onPick(file);
        }}
      />
      <span className="flex size-14 items-center justify-center rounded-full bg-primary text-2xl font-light text-white">+</span>
      <p className="mt-3 text-sm font-semibold text-ink-strong">Tải CV mới lên</p>
      <p className="mt-1 text-xs text-muted">Kéo thả hoặc chọn file PDF, DOCX tối đa 5 MB</p>
      <Button className="mt-4" size="sm" isLoading={isUploading} onClick={() => inputRef.current?.click()}>
        Chọn file
      </Button>
      {progress !== null && (
        <div className="mt-4 w-full max-w-48">
          <div className="h-1.5 overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted tabular-nums">Đang tải lên {progress}%</p>
        </div>
      )}
    </div>
  );
}

export function Resumes() {
  const queryClient = useQueryClient();
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [analysisResume, setAnalysisResume] = useState<ResumeResponse | null>(null);
  const [deleting, setDeleting] = useState<ResumeResponse | null>(null);

  const resumesQuery = useQuery({
    queryKey: resumeKeys.list(0, 20),
    queryFn: () => resumeApi.list(0, 20),
    refetchInterval: (query) =>
      query.state.data?.items.some((resume) => resume.parseStatus === 'PENDING' || resume.parseStatus === 'PROCESSING')
        ? 5000
        : false,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: resumeKeys.lists() });

  const upload = useMutation({
    mutationFn: (file: File) => resumeApi.upload(file, setProgress),
    onSuccess: async (result) => {
      setProgress(null);
      setNotice(
        result.duplicateOf === null
          ? 'Tải CV lên thành công. AI sẽ đọc CV trong giây lát.'
          : 'Đã tải CV lên. CV này giống một CV bạn tải trước đó.',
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
      setNotice('Đã đặt CV mặc định. AI sẽ gợi ý việc dựa trên CV này.');
      await invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: resumeApi.remove,
    onSuccess: async () => {
      setNotice('Đã xóa CV.');
      setDeleting(null);
      await invalidate();
    },
    onError: () => setDeleting(null),
  });

  const openFile = useMutation({
    mutationFn: resumeApi.getFileLink,
    onSuccess: ({ url }) => window.open(url, '_blank', 'noopener,noreferrer'),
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
  const processing = resumes.filter((resume) => resume.parseStatus === 'PENDING' || resume.parseStatus === 'PROCESSING').length;
  const actionError = setDefault.error ?? remove.error ?? openFile.error;

  return (
    <CandidatePanel
      title="CV của tôi"
      description="CV mặc định được chọn sẵn khi bạn ứng tuyển và dùng để AI gợi ý việc làm."
      action={
        <>
          <input
            ref={uploadInputRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) handlePick(file);
            }}
          />
          <Button size="sm" isLoading={upload.isPending} onClick={() => uploadInputRef.current?.click()}>
            + Tải CV lên
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {fileError && <Alert type="error" message={fileError} />}
        {notice && <Alert type="success" message={notice} />}
        {actionError && <Alert type="error" message={extractApiErrors(actionError).generalError ?? actionError.message} />}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-ink-strong">
            CV đã tải lên <span className="font-normal text-muted tabular-nums">({resumes.length}/10)</span>
          </h2>
          {processing > 0 && (
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <Spinner size="sm" /> AI đang đọc {processing} CV
            </span>
          )}
        </div>

        {resumesQuery.isPending ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-64 rounded-panel" />
            ))}
          </div>
        ) : resumesQuery.error ? (
          <Alert type="error" message={resumesQuery.error.message} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {resumes.map((resume) => {
              const kind = resumeFileKind(resume.contentType, resume.originalFilename);
              const parse = PARSE_STATUS_META[resume.parseStatus];
              const busy = resume.parseStatus === 'PENDING' || resume.parseStatus === 'PROCESSING';
              return (
                <article
                  key={resume.id}
                  className={`group flex flex-col overflow-hidden rounded-panel border bg-surface transition-[border-color,box-shadow] hover:shadow-panel-hover ${
                    resume.isDefault ? 'border-primary ring-2 ring-primary/15' : 'border-line hover:border-primary/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openFile.mutate(resume.id)}
                    className={`relative flex h-32 items-center justify-center bg-linear-to-br ${KIND_STYLE[kind] ?? 'from-surface-muted to-surface text-muted'}`}
                    aria-label={`Xem ${resume.originalFilename}`}
                  >
                    <FileIcon className="size-12 opacity-80" />
                    <span className="absolute right-3 bottom-3 rounded-sm bg-surface px-1.5 py-0.5 text-[10px] font-bold">
                      {RESUME_KIND_LABEL[kind]}
                    </span>
                    {resume.isDefault && (
                      <span className="absolute top-3 left-3 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-white">
                        ★ CV mặc định
                      </span>
                    )}
                    {openFile.isPending && openFile.variables === resume.id && (
                      <span className="absolute inset-0 flex items-center justify-center bg-surface/60">
                        <Spinner />
                      </span>
                    )}
                  </button>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <p className="line-clamp-2 text-sm font-semibold break-all text-ink-strong" title={resume.originalFilename}>
                      {resume.originalFilename}
                    </p>
                    <p className="text-xs text-muted tabular-nums">
                      {formatFileSize(resume.sizeBytes)} · {formatUploadDate(resume.createdAt)}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {busy && <Spinner size="sm" />}
                      <Badge variant={parse.variant}>{parse.label}</Badge>
                    </div>
                    <div className="mt-auto flex flex-wrap gap-1.5 border-t border-line pt-3">
                      {resume.parseStatus === 'DONE' && (
                        <Button size="sm" variant="secondary" onClick={() => setAnalysisResume(resume)}>
                          <SparkIcon className="size-4" /> Phân tích AI
                        </Button>
                      )}
                      {!resume.isDefault && (
                        <Button
                          size="sm"
                          variant="ghost"
                          isLoading={setDefault.isPending && setDefault.variables === resume.id}
                          onClick={() => setDefault.mutate(resume.id)}
                        >
                          Đặt mặc định
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto text-danger hover:bg-danger-soft hover:text-danger"
                        onClick={() => {
                          remove.reset();
                          setDeleting(resume);
                        }}
                      >
                        Xóa
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
            {resumes.length < 10 && <UploadTile isUploading={upload.isPending} progress={progress} onPick={handlePick} />}
          </div>
        )}

        <div className="flex gap-3 rounded-panel border border-primary/20 bg-primary-soft p-4 text-[13px] leading-6 text-ink">
          <SparkIcon className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>
            Sau khi tải lên, AI đọc CV để lấy kỹ năng, học vấn và kinh nghiệm. Bạn có thể sửa kỹ năng AI đọc sai trong mục
            <span className="font-semibold"> Phân tích AI</span>. CV càng rõ ràng, gợi ý việc càng chính xác.
          </p>
        </div>
      </div>

      <ResumeAnalysisModal open={analysisResume !== null} resume={analysisResume} onClose={() => setAnalysisResume(null)} />

      <Modal
        open={deleting !== null}
        onClose={() => !remove.isPending && setDeleting(null)}
        title="Xóa CV"
        description={deleting?.originalFilename}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={remove.isPending}>
              Hủy
            </Button>
            <Button variant="danger" isLoading={remove.isPending} onClick={() => deleting && remove.mutate(deleting.id)}>
              Xóa CV
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          CV đã dùng để ứng tuyển vẫn được nhà tuyển dụng xem trong đơn cũ.
          {deleting?.isDefault ? ' Đây là CV mặc định, CV mới nhất còn lại sẽ thành mặc định.' : ''}
        </p>
      </Modal>
    </CandidatePanel>
  );
}
