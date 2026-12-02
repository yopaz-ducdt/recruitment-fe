import { useRef, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { resumeApi, resumeKeys } from '@/services/resumeApi';
import type { ResumeParseStatus, ResumeResponse } from '@/types/resume';
import { extractApiErrors } from '@/utils/validation';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];

const parseStatusLabel: Record<ResumeParseStatus, { text: string; variant: 'neutral' | 'ai' | 'success' | 'danger' }> = {
  PENDING: { text: 'Chờ AI xử lý', variant: 'neutral' },
  PROCESSING: { text: 'Đang phân tích', variant: 'ai' },
  DONE: { text: 'Đã phân tích', variant: 'success' },
  FAILED: { text: 'Phân tích lỗi', variant: 'danger' },
};

const formatSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (value: string): string =>
  new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

function validateFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((extension) => lower.endsWith(extension))) {
    return 'CV phải là file PDF hoặc Word (.docx).';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'File CV vượt quá dung lượng cho phép (tối đa 5 MB).';
  }
  if (file.size === 0) {
    return 'Vui lòng chọn file CV để tải lên.';
  }
  return null;
}

export function Resumes() {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const resumesQuery = useQuery({
    queryKey: resumeKeys.list(0, 20),
    queryFn: () => resumeApi.list(0, 20),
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
          ? 'Tải CV lên thành công.'
          : 'Tải CV lên thành công. CV này trùng nội dung với một CV bạn đã tải trước đó.',
      );
      if (inputRef.current) inputRef.current.value = '';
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

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    setFileError(null);
    setNotice(null);
    if (!file) return;

    const error = validateFile(file);
    if (error) {
      setFileError(error);
      event.currentTarget.value = '';
      return;
    }
    upload.mutate(file);
  };

  const resumes = resumesQuery.data?.items ?? [];
  const atLimit = resumes.length >= 10;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Không gian ứng viên
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">CV của tôi</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Tải lên PDF hoặc DOCX (tối đa 5 MB, tối đa 10 CV). CV mặc định được dùng khi ứng tuyển.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            id="resume-upload"
            onChange={handleFileChange}
            disabled={upload.isPending || atLimit}
          />
          <Button
            onClick={() => inputRef.current?.click()}
            isLoading={upload.isPending}
            disabled={atLimit}
          >
            + Tải CV lên
          </Button>
          {atLimit && (
            <p className="text-xs text-muted">Đã đạt giới hạn 10 CV. Xóa bớt để tải CV mới.</p>
          )}
        </div>
      </header>

      {progress !== null && (
        <div className="space-y-1.5">
          <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-muted">Đang tải lên... {progress}%</p>
        </div>
      )}

      {fileError && <Alert type="error" message={fileError} />}
      {notice && <Alert type="success" message={notice} />}
      {setDefault.error && <Alert type="error" message={setDefault.error.message} />}
      {remove.error && <Alert type="error" message={remove.error.message} />}
      {openFile.error && <Alert type="error" message={openFile.error.message} />}

      {resumesQuery.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : resumesQuery.error ? (
        <Alert type="error" message={resumesQuery.error.message} />
      ) : resumes.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="font-semibold text-ink">Bạn chưa có CV nào</h2>
          <p className="mt-2 text-sm text-muted">
            Tải lên CV đầu tiên để bắt đầu ứng tuyển và nhận phân tích từ AI.
          </p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {resumes.map((resume: ResumeResponse) => {
            const parse = parseStatusLabel[resume.parseStatus];
            const isActing =
              (setDefault.isPending && setDefault.variables === resume.id) ||
              (remove.isPending && remove.variables === resume.id) ||
              (openFile.isPending && openFile.variables === resume.id);
            return (
              <Card key={resume.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-ink">
                      {resume.originalFilename}
                    </span>
                    {resume.isDefault && <Badge variant="primary">Mặc định</Badge>}
                    <Badge variant={parse.variant}>{parse.text}</Badge>
                  </div>
                  <p className="text-xs text-muted tabular-nums">
                    {formatSize(resume.sizeBytes)} • Tải lên {formatDate(resume.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openFile.mutate(resume.id)}
                    isLoading={openFile.isPending && openFile.variables === resume.id}
                    disabled={isActing}
                  >
                    Xem file
                  </Button>
                  {!resume.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDefault.mutate(resume.id)}
                      isLoading={setDefault.isPending && setDefault.variables === resume.id}
                      disabled={isActing}
                    >
                      Đặt mặc định
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => remove.mutate(resume.id)}
                    isLoading={remove.isPending && remove.variables === resume.id}
                    disabled={isActing}
                  >
                    Xóa
                  </Button>
                </div>
              </Card>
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
  );
}
