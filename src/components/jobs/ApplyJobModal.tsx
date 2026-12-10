import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { Spinner } from '@/components/ui/Spinner';
import { applicationApi, applicationKeys } from '@/services/applicationApi';
import { resumeApi, resumeKeys } from '@/services/resumeApi';
import { extractApiErrors } from '@/utils/validation';
import type { ResumeResponse } from '@/types/resume';

interface ApplyJobModalProps {
  open: boolean;
  onClose: () => void;
  jobId: number;
  jobTitle: string;
}

const MAX_COVER_LETTER = 5000;

function ResumeOption({
  resume,
  checked,
  onSelect,
}: {
  resume: ResumeResponse;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-panel border p-3 transition-colors ${
        checked ? 'border-primary bg-primary-soft/50' : 'border-line hover:border-primary/40'
      }`}
    >
      <input
        type="radio"
        name="resume"
        checked={checked}
        onChange={onSelect}
        className="mt-0.5 size-4 shrink-0 accent-primary"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink-strong">
          {resume.originalFilename}
        </span>
        <span className="mt-0.5 block text-[12px] text-muted">
          {resume.isDefault ? 'CV mặc định · ' : ''}
          {resume.parseStatus === 'DONE'
            ? 'Đã phân tích bởi AI'
            : resume.parseStatus === 'FAILED'
              ? 'Phân tích lỗi'
              : 'Đang chờ AI phân tích'}
        </span>
      </span>
    </label>
  );
}

export function ApplyJobModal({ open, onClose, jobId, jobTitle }: ApplyJobModalProps) {
  const queryClient = useQueryClient();
  const [resumeId, setResumeId] = useState<number | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const resumesQuery = useQuery({
    queryKey: resumeKeys.list(0, 50),
    queryFn: () => resumeApi.list(0, 50),
    enabled: open,
  });

  const resumes = resumesQuery.data?.items ?? [];
  const defaultResumeId = resumes.find((resume) => resume.isDefault)?.id ?? resumes[0]?.id ?? null;
  const selectedResumeId = resumeId ?? defaultResumeId;

  const applyMutation = useMutation({
    mutationFn: () =>
      applicationApi.submit({
        jobId,
        resumeId: selectedResumeId as number,
        coverLetter: coverLetter.trim(),
      }),
    onSuccess: async () => {
      setSubmitted(true);
      await queryClient.invalidateQueries({ queryKey: applicationKeys.all });
    },
  });

  const handleClose = () => {
    setResumeId(null);
    setCoverLetter('');
    setLocalError(null);
    setSubmitted(false);
    applyMutation.reset();
    onClose();
  };

  const handleSubmit = () => {
    if (selectedResumeId === null) {
      setLocalError('Vui lòng chọn CV để gửi hồ sơ.');
      return;
    }
    setLocalError(null);
    applyMutation.mutate();
  };

  const error = localError ?? (applyMutation.error ? extractApiErrors(applyMutation.error).generalError : null);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={submitted ? 'Ứng tuyển thành công' : 'Ứng tuyển vào vị trí'}
      description={submitted ? undefined : jobTitle}
      size="lg"
      footer={
        submitted ? (
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleClose}>
              Đóng
            </Button>
          </div>
        ) : (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={handleClose}>
              Hủy
            </Button>
            <Button
              onClick={handleSubmit}
              isLoading={applyMutation.isPending}
              disabled={resumesQuery.isPending || resumes.length === 0}
            >
              Gửi hồ sơ ứng tuyển
            </Button>
          </div>
        )
      }
    >
      {submitted ? (
        <div className="space-y-3 py-2">
          <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-primary">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-6">
              <path
                d="m5 12.5 4.5 4.5L19 7.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <p className="text-sm leading-6 text-ink">
            Hồ sơ của bạn đã được gửi tới nhà tuyển dụng cho vị trí “{jobTitle}”. Bạn có thể theo
            dõi trạng thái trong mục Đơn ứng tuyển.
          </p>
          <Link
            to="/candidate/applications"
            className="text-sm font-semibold text-primary hover:text-primary-strong"
          >
            Xem đơn ứng tuyển của tôi →
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {error && <Alert type="error" message={error} />}

          <section>
            <h3 className="text-sm font-bold text-ink-strong">Chọn CV</h3>
            <p className="mt-1 text-[12px] text-muted">
              Nhà tuyển dụng sẽ nhận bản CV bạn chọn cùng thư giới thiệu.
            </p>

            {resumesQuery.isPending ? (
              <div className="mt-3 flex items-center gap-2 text-sm text-muted">
                <Spinner size="sm" /> Đang tải danh sách CV...
              </div>
            ) : resumesQuery.error ? (
              <Alert
                type="error"
                className="mt-3"
                message="Chưa tải được danh sách CV. Vui lòng đóng hộp thoại và thử lại."
              />
            ) : resumes.length === 0 ? (
              <div className="mt-3 rounded-panel border border-dashed border-line bg-surface-muted/60 p-4">
                <p className="text-sm font-medium text-ink-strong">Bạn chưa có CV nào</p>
                <p className="mt-1 text-[13px] text-muted">
                  Tải CV lên trước khi ứng tuyển để nhà tuyển dụng xem được hồ sơ của bạn.
                </p>
                <Link to="/candidate/resumes" className="mt-3 inline-block">
                  <Button size="sm" variant="outline">
                    Tải CV lên
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2" role="radiogroup" aria-label="Chọn CV để ứng tuyển">
                {resumes.map((resume) => (
                  <ResumeOption
                    key={resume.id}
                    resume={resume}
                    checked={selectedResumeId === resume.id}
                    onSelect={() => setResumeId(resume.id)}
                  />
                ))}
              </div>
            )}
          </section>

          <Textarea
            label="Thư giới thiệu (không bắt buộc)"
            placeholder="Giới thiệu ngắn gọn vì sao bạn phù hợp với vị trí này..."
            maxLength={MAX_COVER_LETTER}
            rows={5}
            value={coverLetter}
            onChange={(event) => setCoverLetter(event.target.value)}
            hint={`${coverLetter.length}/${MAX_COVER_LETTER} ký tự`}
          />
        </div>
      )}
    </Modal>
  );
}
