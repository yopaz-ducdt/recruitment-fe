import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/admin/EmptyState';
import { SparkIcon } from '@/components/admin/AdminIcons';
import { CandidatePanel } from '@/components/candidate/CandidatePanel';
import { JobRowCard } from '@/components/candidate/JobRowCard';
import { ScoreRing, SkillChips } from '@/components/recruiter/ScoreBar';
import { recommendationApi, recommendationKeys } from '@/services/recommendationApi';
import type { ApiErrorResponse } from '@/types/api';
import { EMPLOYMENT_TYPE_LABELS, WORKPLACE_TYPE_LABELS, formatDateTime, formatSalary } from '@/utils/jobFormat';

const isResumeNotProcessed = (error: unknown): boolean =>
  isAxiosError<ApiErrorResponse>(error) &&
  error.response?.status === 404 &&
  error.response.data?.code === 'RESUME_NOT_PROCESSED';

export function CandidateRecommendations() {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [clicked, setClicked] = useState<number[]>([]);

  const recommendationsQuery = useQuery({
    queryKey: recommendationKeys.mine(),
    queryFn: recommendationApi.getMine,
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? 10_000 : false),
    retry: false,
  });

  const feedback = useMutation({
    mutationFn: recommendationApi.feedback,
    onSuccess: (_, variables) => {
      if (variables.action === 'DISMISS') setDismissed((current) => [...current, variables.jobId]);
    },
  });

  const data = recommendationsQuery.data;

  const recordClick = (jobId: number) => {
    if (!data?.batchId || clicked.includes(jobId)) return;
    setClicked((current) => [...current, jobId]);
    feedback.mutate({ batchId: data.batchId, jobId, action: 'CLICK' });
  };

  if (recommendationsQuery.isPending) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-28 w-full rounded-panel" />
        <Skeleton className="h-36 w-full rounded-panel" />
        <Skeleton className="h-36 w-full rounded-panel" />
      </div>
    );
  }

  if (recommendationsQuery.error) {
    if (isResumeNotProcessed(recommendationsQuery.error)) {
      return (
        <CandidatePanel title="Việc làm gợi ý cho bạn">
          <EmptyState
            title="AI chưa có CV để đối sánh"
            description="Tải CV lên và đặt làm CV mặc định. Khi AI đọc xong CV, bạn sẽ thấy danh sách việc phù hợp nhất ở đây."
            action={
              <Link to="/candidate/resumes">
                <Button>Tải CV lên</Button>
              </Link>
            }
          />
        </CandidatePanel>
      );
    }
    return <Alert type="error" message={recommendationsQuery.error.message} />;
  }

  if (!data) return null;
  const items = data.items.filter((item) => !dismissed.includes(item.job.id));

  return (
    <CandidatePanel
      title="Việc làm gợi ý cho bạn"
      description="AI xếp hạng việc làm theo mức độ khớp giữa CV của bạn và yêu cầu công việc."
      action={
        <Link to="/candidate/preferences">
          <Button variant="outline" size="sm">
            Cài đặt nguyện vọng
          </Button>
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-panel bg-linear-to-r from-brand-from to-brand-to p-4 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/20">
              <SparkIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">
                Dựa trên CV <span className="underline decoration-white/50">{data.resume.originalFilename}</span>
              </p>
              <p className="text-xs text-white/80">
                {data.generatedAt ? `Cập nhật ${formatDateTime(data.generatedAt)}` : 'Đang chuẩn bị gợi ý'} · {items.length} việc làm
              </p>
            </div>
          </div>
          <Link to="/candidate/resumes" className="text-sm font-semibold text-white hover:underline">
            Đổi CV mặc định →
          </Link>
        </div>

        {data.status === 'PENDING' && (
          <div className="flex items-start gap-3 rounded-panel border border-line p-4">
            <Spinner size="md" className="mt-0.5 text-primary" />
            <div>
              <p className="text-sm font-semibold text-ink-strong">AI đang đối sánh CV của bạn với việc làm</p>
              <p className="mt-0.5 text-[13px] text-muted">Danh sách xuất hiện sau ít phút, trang tự làm mới.</p>
            </div>
          </div>
        )}

        {data.status === 'READY' && items.length === 0 && (
          <EmptyState
            title="Chưa có việc làm đủ phù hợp"
            description="Bổ sung kỹ năng cho CV hoặc cập nhật nguyện vọng để AI gợi ý chính xác hơn."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/candidate/resumes">
                  <Button size="sm" variant="outline">
                    Cập nhật CV
                  </Button>
                </Link>
                <Link to="/jobs">
                  <Button size="sm">Tự tìm việc</Button>
                </Link>
              </div>
            }
          />
        )}

        {items.length > 0 && (
          <div className="space-y-3">
            {items.map((item) => {
              const { job } = item;
              const dismissing = feedback.isPending && feedback.variables?.jobId === job.id && feedback.variables.action === 'DISMISS';
              return (
                <JobRowCard
                  key={job.id}
                  leading={
                    <div className="flex w-16 shrink-0 flex-col items-center gap-1">
                      <ScoreRing score={item.score} size={60} />
                      <span className="text-[10px] font-semibold text-muted">Hạng #{item.rank}</span>
                    </div>
                  }
                  title={job.title}
                  companyName={job.company.name}
                  to={`/jobs/${job.id}`}
                  onOpen={() => recordClick(job.id)}
                  salary={formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}
                  tags={[job.location || 'Toàn quốc', EMPLOYMENT_TYPE_LABELS[job.employmentType], WORKPLACE_TYPE_LABELS[job.workplaceType]]}
                  meta={item.summary ?? undefined}
                  actions={
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={dismissing}
                        onClick={() =>
                          data.batchId && feedback.mutate({ batchId: data.batchId, jobId: job.id, action: 'DISMISS' })
                        }
                      >
                        {dismissing ? 'Đang ẩn…' : 'Không quan tâm'}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          recordClick(job.id);
                          navigate(`/jobs/${job.id}`);
                        }}
                      >
                        Xem và ứng tuyển
                      </Button>
                    </>
                  }
                >
                  {item.reason && (
                    <div className="mt-3 pl-20">
                      <SkillChips matched={item.reason.matchedSkills} missing={item.reason.missingRequiredSkills} />
                    </div>
                  )}
                </JobRowCard>
              );
            })}
          </div>
        )}

        {feedback.error && <Alert type="error" message="Chưa ghi nhận được phản hồi, vui lòng thử lại." />}
      </div>
    </CandidatePanel>
  );
}
