import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  defaultInterviewDateTimeValue,
  toDateTimeLocalValue,
} from '@/utils/interviewFormat';
import type {
  CreateInterviewRequest,
  InterviewResponse,
  InterviewType,
} from '@/types/interview';

interface InterviewFormProps {
  initial?: InterviewResponse | null;
  defaultRound?: number;
  isPending: boolean;
  error: string | null;
  submitLabel?: string;
  onSubmit: (values: CreateInterviewRequest) => void;
  onCancel: () => void;
}

export function InterviewForm({
  initial,
  defaultRound,
  isPending,
  error,
  submitLabel = 'Lưu lịch phỏng vấn',
  onSubmit,
  onCancel,
}: InterviewFormProps) {
  const initialRound = initial?.roundNumber ?? defaultRound ?? 1;
  const [roundNumber, setRoundNumber] = useState(String(initialRound));
  const [title, setTitle] = useState(initial?.title ?? `Phỏng vấn vòng ${initialRound}`);
  const [interviewType, setInterviewType] = useState<InterviewType>(
    initial?.interviewType ?? 'ONLINE',
  );
  const [scheduledAt, setScheduledAt] = useState(
    initial ? toDateTimeLocalValue(initial.scheduledAt) : defaultInterviewDateTimeValue(),
  );
  const [durationMinutes, setDurationMinutes] = useState(
    String(initial?.durationMinutes ?? 45),
  );
  const [locationOrUrl, setLocationOrUrl] = useState(initial?.locationOrUrl ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    const round = Number(roundNumber);
    const duration = Number(durationMinutes);
    const trimmedLocation = locationOrUrl.trim();
    const trimmedNote = note.trim();

    if (!trimmedTitle) {
      nextErrors.title = 'Nhập tiêu đề buổi phỏng vấn.';
    } else if (trimmedTitle.length > 200) {
      nextErrors.title = 'Tiêu đề không được vượt quá 200 ký tự.';
    }

    if (!Number.isInteger(round) || round < 1 || round > 20) {
      nextErrors.roundNumber = 'Vòng phỏng vấn phải từ 1 đến 20.';
    }

    if (!Number.isInteger(duration) || duration < 15 || duration > 480) {
      nextErrors.durationMinutes = 'Thời lượng phải từ 15 đến 480 phút.';
    }

    if (!scheduledAt) {
      nextErrors.scheduledAt = 'Chọn thời gian bắt đầu.';
    } else if (Number.isNaN(new Date(scheduledAt).getTime())) {
      nextErrors.scheduledAt = 'Thời gian bắt đầu không hợp lệ.';
    } else if (new Date(scheduledAt).getTime() <= Date.now()) {
      nextErrors.scheduledAt = 'Thời gian bắt đầu phải ở tương lai.';
    }

    if (!trimmedLocation) {
      nextErrors.locationOrUrl =
        interviewType === 'ONLINE'
          ? 'Nhập link tham gia phỏng vấn trực tuyến.'
          : 'Nhập địa điểm phỏng vấn.';
    } else if (
      interviewType === 'ONLINE' &&
      !/^https?:\/\//i.test(trimmedLocation)
    ) {
      nextErrors.locationOrUrl = 'Link phải bắt đầu bằng http:// hoặc https://.';
    }

    if (trimmedNote.length > 2000) {
      nextErrors.note = 'Ghi chú không được vượt quá 2000 ký tự.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    onSubmit({
      roundNumber: round,
      title: trimmedTitle,
      interviewType,
      scheduledAt: new Date(scheduledAt).toISOString(),
      durationMinutes: duration,
      locationOrUrl: trimmedLocation,
      note: trimmedNote || null,
    });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {error && <Alert type="error" message={error} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Vòng phỏng vấn"
          type="number"
          min={1}
          max={20}
          step={1}
          required
          value={roundNumber}
          error={fieldErrors.roundNumber}
          onChange={(event) => setRoundNumber(event.target.value)}
        />
        <Input
          label="Thời lượng (phút)"
          type="number"
          min={15}
          max={480}
          step={5}
          required
          value={durationMinutes}
          error={fieldErrors.durationMinutes}
          onChange={(event) => setDurationMinutes(event.target.value)}
        />
      </div>

      <Input
        label="Tiêu đề buổi phỏng vấn"
        required
        maxLength={200}
        value={title}
        placeholder="Ví dụ: Phỏng vấn kỹ thuật vòng 1"
        error={fieldErrors.title}
        onChange={(event) => setTitle(event.target.value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Hình thức"
          value={interviewType}
          onChange={(event) => setInterviewType(event.target.value as InterviewType)}
        >
          <option value="ONLINE">Trực tuyến</option>
          <option value="OFFLINE">Tại văn phòng</option>
        </Select>
        <Input
          label="Thời gian bắt đầu"
          type="datetime-local"
          required
          value={scheduledAt}
          error={fieldErrors.scheduledAt}
          onChange={(event) => setScheduledAt(event.target.value)}
        />
      </div>

      <Input
        label={interviewType === 'ONLINE' ? 'Link tham gia' : 'Địa điểm'}
        required
        value={locationOrUrl}
        placeholder={
          interviewType === 'ONLINE'
            ? 'https://meet.google.com/...'
            : 'Ví dụ: Phòng họp tầng 5, Tòa nhà ABC, Quận 1'
        }
        hint={
          interviewType === 'ONLINE'
            ? 'Ứng viên sẽ mở link này để tham gia buổi phỏng vấn.'
            : 'Địa chỉ cụ thể để ứng viên đến đúng nơi.'
        }
        error={fieldErrors.locationOrUrl}
        onChange={(event) => setLocationOrUrl(event.target.value)}
      />

      <Textarea
        label="Ghi chú cho ứng viên (không bắt buộc)"
        rows={4}
        maxLength={2000}
        value={note}
        placeholder="Chuẩn bị nội dung gì, liên hệ ai khi đến, trang phục..."
        error={fieldErrors.note}
        hint={`${note.length}/2000 ký tự`}
        onChange={(event) => setNote(event.target.value)}
      />

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel} disabled={isPending}>
          Hủy
        </Button>
        <Button type="submit" isLoading={isPending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
