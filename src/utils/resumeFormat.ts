import type { ResumeParseStatus } from '@/types/resume';

export type ResumeFileKind = 'pdf' | 'docx' | 'other';

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const MAX_RESUME_COUNT = 10;
export const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.docx'];

export const resumeFileKind = (contentType: string, filename: string): ResumeFileKind => {
  const lower = `${contentType} ${filename}`.toLowerCase();
  if (lower.includes('pdf')) return 'pdf';
  if (lower.includes('docx') || lower.includes('word')) return 'docx';
  return 'other';
};

export const RESUME_KIND_LABEL: Record<ResumeFileKind, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
  other: 'Tệp',
};

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const formatUploadDate = (value: string): string =>
  new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const PARSE_STATUS_META: Record<
  ResumeParseStatus,
  { label: string; hint: string; variant: 'neutral' | 'ai' | 'success' | 'danger' }
> = {
  PENDING: { label: 'Chờ AI xử lý', hint: 'CV sẽ được phân tích trong ít phút.', variant: 'neutral' },
  PROCESSING: { label: 'Đang phân tích', hint: 'AI đang bóc tách nội dung CV.', variant: 'ai' },
  DONE: { label: 'Đã phân tích', hint: 'Kỹ năng và kinh nghiệm đã được trích xuất.', variant: 'success' },
  FAILED: { label: 'Phân tích lỗi', hint: 'Hãy thử tải lại CV để AI xử lý lại.', variant: 'danger' },
};

export const validateResumeFile = (file: File): string | null => {
  const lower = file.name.toLowerCase();
  if (!ALLOWED_RESUME_EXTENSIONS.some((extension) => lower.endsWith(extension))) {
    return 'CV phải là file PDF hoặc Word (.docx).';
  }
  if (file.size > MAX_RESUME_BYTES) {
    return 'File CV vượt quá dung lượng cho phép (tối đa 5 MB).';
  }
  if (file.size === 0) {
    return 'Vui lòng chọn file CV để tải lên.';
  }
  return null;
};
