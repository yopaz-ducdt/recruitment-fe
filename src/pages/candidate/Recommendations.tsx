import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { JobCard } from '@/components/jobs/JobCard';
import { recommendationApi, recommendationKeys } from '@/services/recommendationApi';
import { formatDateTime, toPercent } from '@/utils/jobFormat';
import type { ApiErrorResponse } from '@/types/api';
import type { RecommendationItemResponse } from '@/types/recommendation';

const isResumeNotProcessed = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) &&
  error.response?.status === 404 &&
  error.response.data?.code === 'RESUME_NOT_PROCESSED';

function ReasonPanel({
  item,
  onDismiss,
  dismissing,
}: {
  item: RecommendationItemResponse;
  onDismiss: () => void;
  dismissing: boolean;
}) {
  const reason = item.reason;

  return (
    <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-2">
        {item.summary && (
          <p className="text-[13px] leading-6 text-ink">{item.summary}</p>
        )}

        {(reason?.matchedSkills.length || reason?.missingRequiredSkills.length) ? (
          <div className="flex flex-wrap gap-1.5">
            {reason?.matchedSkills.map((skill) => (
              <span
                key={`matched-${skill}`}
                className="rounded-full bg-success-soft px-2.5 py-[3px] text-[11px] font-semibold text-primary"
              >
                ✓ {skill}
              </span>
            ))}
            {reason?.missingRequiredSkills.map((skill) => (
              <span
                key={`missing-${skill}`}
                className="rounded-full bg-warning-soft px-2.5 py-[3px] text-[11px] font-semibold text-warning"
              >
                Thiếu: {skill}
              </span>
            ))}
          </div>
        ) : null}

        {reason && reason.jobSkillCount > 0 && (
          <p className="text-[11px] text-muted">
            Khớp {reason.matchedCount}/{reason.jobSkillCount} kỹ năng công việc yêu cầu.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onDismiss}
        disabled={dismissing}
        className="shrink-0 self-start rounded-full px-2.5 py-1 text-[12px] font-semibold text-muted transition-colors hover:bg-surface-muted hover:text-danger disabled:opacity-50"
      >
        {dismissing ? 'Đang ẩn...' : 'Không quan tâm'}
      </button>
    </div>
  );
}

export function CandidateRecommendations() {
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [clicked, setClicked] = useState<number[]>([]);

  const recommendationsQuery = useQuery({
    queryKey: recommendationKeys.mine(),
    queryFn: recommendationApi.getMine,
    refetchInterval: (query) =>
      query.state.data?.status === 'PENDING' ? 10_000 : false,
    retry: false,
  });

  const feedback = useMutation({
    mutationFn: recommendationApi.feedback,
    onSuccess: (_, variables) => {
      if (variables.action === 'DISMISS') {
        setDismissed((current) => [...current, variables.jobId]);
      }
    },
  });

  const sendFeedback = (
    action: 'CLICK' | 'DISMISS',
    jobId: number,
    batchId: string | null,
  ) => {
    if (!batchId) return;
    feedback.mutate({ batchId, jobId, action });
  };

  const data = recommendationsQuery.data;
  const items = (data?.items ?? []).filter((item) => !dismissed.includes(item.job.id));

  if (recommendationsQuery.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-24 w-full rounded-hero" />
        <Skeleton className="h-32 w-full rounded-panel" />
        <Skeleton className="h-32 w-full rounded-panel" />
      </div>
    );
  }

  if (recommendationsQuery.error) {
    if (isResumeNotProcessed(recommendationsQuery.error)) {
      return (
        <div className="space-y-5">
          <header>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              AI Matching
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">
              Việc làm gợi ý cho bạn
            </h1>
          </header>

          <Card className="py-10 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-ai-soft text-ai">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-7">
                <path
                  d="M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M18 6l-2 2M8 16l-2 2"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </span>
            <h2 className="mt-3 text-base font-bold text-ink-strong">
              AI chưa có CV mặc định để đối sánh
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted">
              Tải CV lên và đặt làm CV mặc định. Sau khi AI bóc tách xong nội dung, hệ thống sẽ
              gợi ý những việc làm phù hợp nhất với bạn.
            </p>
            <Link to="/candidate/resumes" className="mt-4 inline-block">
              <Button>Quản lý CV của tôi</Button>
            </Link>
          </Card>
        </div>
      );
    }

    return <Alert type="error" message={recommendationsQuery.error.message} />;
  }

  if (!data) return null;

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">AI Matching</p>
          <h1 className="mt-2 text-[26px] font-bold leading-8 text-ink-strong sm:text-3xl">
            Việc làm gợi ý cho bạn
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Dựa trên CV mặc định <span className="font-semibold text-ink">{data.resume.originalFilename}</span>.
            Điểm phù hợp được tính từ kỹ năng và nội dung công việc.
          </p>
        </div>
        {data.generatedAt && (
          <span className="text-[12px] text-muted tabular-nums">
            Cập nhật {formatDateTime(data.generatedAt)}
          </span>
        )}
      </header>

      {data.status === 'PENDING' && (
        <Card className="flex items-start gap-3 py-5">
          <Spinner size="md" className="mt-0.5 text-primary" />
          <div>
            <h2 className="text-sm font-bold text-ink-strong">AI đang đối sánh hồ sơ của bạn</h2>
            <p className="mt-1 text-[13px] leading-6 text-muted">
              Danh sách gợi ý sẽ xuất hiện sau ít phút. Trang tự động cập nhật, bạn có thể quay
              lại sau.
            </p>
          </div>
        </Card>
      )}

      {data.status === 'READY' && items.length === 0 && (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">Chưa có gợi ý phù hợp</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Hãy bổ sung kỹ năng cho CV hoặc cập nhật nguyện vọng việc làm để AI gợi ý chính xác hơn.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link to="/candidate/resumes">
              <Button size="sm" variant="outline">Cập nhật CV</Button>
            </Link>
            <Link to="/candidate/preferences">
              <Button size="sm" variant="ghost">Cập nhật nguyện vọng</Button>
            </Link>
          </div>
        </Card>
      )}

      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => (
            <article
              key={item.job.id}
              className="overflow-hidden rounded-[18px] border border-line bg-surface shadow-panel"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line bg-ai-soft/60 px-4 py-2">
                <span className="flex items-center gap-2 text-[12px] font-semibold text-ai">
                  <Badge variant="ai">#{item.rank}</Badge>
                  Điểm phù hợp {toPercent(item.score)}%
                </span>
                <span className="text-[11px] text-muted">
                  {item.reason?.matchedCount ?? 0} kỹ năng khớp
                </span>
              </div>

              <div className="p-2 sm:p-3">
                <JobCard
                  job={item.job}
                  matchPercent={toPercent(item.score)}
                  onOpen={() => {
                    if (clicked.includes(item.job.id)) return;
                    setClicked((current) => [...current, item.job.id]);
                    sendFeedback('CLICK', item.job.id, data.batchId);
                  }}
                />
              </div>

              <ReasonPanel
                item={item}
                dismissing={feedback.isPending && feedback.variables?.jobId === item.job.id}
                onDismiss={() => sendFeedback('DISMISS', item.job.id, data.batchId)}
              />
            </article>
          ))}
        </div>
      )}

      {feedback.error && (
        <Alert type="error" message="Chưa ghi nhận được phản hồi. Vui lòng thử lại." />
      )}
    </div>
  );
}
