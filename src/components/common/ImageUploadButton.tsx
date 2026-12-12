import { useRef, useState, type ChangeEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp';
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/** Returns a message when the file is not a PNG, JPG or WebP image of at most 2 MB, otherwise null. */
function imageFileProblem(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Chỉ chấp nhận ảnh PNG, JPG hoặc WebP.';
  if (file.size > IMAGE_MAX_BYTES) return 'Ảnh không được vượt quá 2 MB.';
  return null;
}

interface ImageUploadButtonProps {
  label: string;
  isPending: boolean;
  disabled?: boolean;
  /** Message from the last failed upload, shown until the next attempt. */
  error?: string | null;
  onSelect: (file: File) => void;
}

/** A button that opens the file picker. A file that fails the local check is not sent. */
export function ImageUploadButton({ label, isPending, disabled = false, error, onSelect }: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Clear the input so that choosing the same file again still fires onChange.
    event.target.value = '';
    if (!file) return;
    const problem = imageFileProblem(file);
    setLocalError(problem);
    if (!problem) onSelect(file);
  };

  const message = localError ?? error ?? null;

  return (
    <div className="min-w-0 space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleChange}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        isLoading={isPending}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {label}
      </Button>
      {message && <Alert type="error" message={message} />}
    </div>
  );
}
