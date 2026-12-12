import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const validateImage = (file: File): string | null => {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Chỉ chấp nhận ảnh PNG, JPG hoặc WebP.';
  }
  if (file.size === 0) {
    return 'Vui lòng chọn ảnh để tải lên.';
  }
  if (file.size > MAX_BYTES) {
    return 'Ảnh không được vượt quá 2 MB.';
  }
  return null;
};

interface ImageUploadCardProps {
  title: string;
  description: string;
  imageUrl: string | null;
  alt: string;
  fallback: ReactNode;
  shape?: 'circle' | 'square';
  fit?: 'cover' | 'contain';
  isPending: boolean;
  error: string | null;
  disabled?: boolean;
  disabledHint?: string;
  onUpload: (file: File) => void;
}

export function ImageUploadCard({
  title,
  description,
  imageUrl,
  alt,
  fallback,
  shape = 'circle',
  fit = 'cover',
  isPending,
  error,
  disabled = false,
  disabledHint,
  onUpload,
}: ImageUploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const message = validateImage(file);
    if (message) {
      setLocalError(message);
      return;
    }
    setLocalError(null);
    onUpload(file);
  };

  const previewShape = shape === 'circle' ? 'rounded-full' : 'rounded-panel';

  return (
    <section className="rounded-panel border border-line bg-surface p-5 shadow-panel">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div
          className={`flex size-20 shrink-0 items-center justify-center overflow-hidden border border-line bg-surface-muted ${previewShape} ${
            fit === 'contain' ? 'p-1.5' : ''
          }`}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={alt}
              className={`size-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
            />
          ) : (
            fallback
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-ink-strong">{title}</h2>
          <p className="mt-1 text-[12px] leading-5 text-muted">{description}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              disabled={disabled || isPending}
              onChange={handleChange}
            />
            <Button
              size="sm"
              variant="outline"
              isLoading={isPending}
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              {imageUrl ? 'Đổi ảnh' : 'Chọn ảnh'}
            </Button>
            <span className="text-[11px] text-muted">PNG, JPG hoặc WebP · tối đa 2 MB</span>
          </div>

          {disabled && disabledHint && (
            <p className="mt-2 text-[12px] leading-5 text-muted">{disabledHint}</p>
          )}
        </div>
      </div>

      {localError && <Alert type="error" className="mt-3" message={localError} />}
      {error && <Alert type="error" className="mt-3" message={error} />}
    </section>
  );
}
