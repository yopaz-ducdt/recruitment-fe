import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { evaluationApi, evaluationKeys } from '@/services/evaluationApi';
import type { EvaluationK } from '@/types/evaluation';
import { formatAdminDateTime } from '@/utils/adminLabels';
import { extractApiErrors } from '@/utils/validation';

const K_OPTIONS: EvaluationK[] = [5, 10, 20];

const formatRatio = (value: number): string => `${(value * 100).toFixed(2)}%`;

interface MetricCardProps {
  label: string;
  value: number;
  description: string;
}

function MetricCard({ label, value, description }: MetricCardProps) {
  return (
    <Card padding="md">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-2 text-3xl font-bold tabular-nums text-ink-strong">{formatRatio(value)}</p>
      <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
    </Card>
  );
}

export function AdminEvaluation() {
  const [k, setK] = useState<EvaluationK>(10);

  const query = useQuery({
    queryKey: evaluationKeys.detail(k),
    queryFn: () => evaluationApi.get(k),
    retry: false,
  });

  const result = query.data;
  const errorMessage = query.isError
    ? (extractApiErrors(query.error).generalError ?? 'Chưa tải được số liệu đánh giá.')
    : null;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Đánh giá mô hình"
        description="Precision@K, Recall@K và NDCG@K của mô hình gợi ý. recruitment-ai tính các số liệu này offline."
      />

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chọn giá trị K">
        <span className="text-sm font-medium text-muted">Giá trị K</span>
        {K_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === k}
            onClick={() => setK(option)}
            className={`h-9 rounded-full border px-4 text-sm font-semibold transition-colors ${
              option === k
                ? 'border-primary bg-primary text-white'
                : 'border-line bg-surface text-ink hover:border-primary hover:text-primary'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {errorMessage && <Alert type="error" message={errorMessage} />}

      {query.isPending && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-32 rounded-panel" />
          ))}
        </div>
      )}

      {result && (
        <>
          <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-base font-bold text-ink-strong">
                {result.modelName}
                <Badge variant="primary">{result.version}</Badge>
              </p>
              <p className="mt-1 text-sm text-muted">
                Phiên bản #{result.modelVersionId} · Tính lúc {formatAdminDateTime(result.computedAt)}
              </p>
            </div>
            <Badge variant="neutral">K = {result.k}</Badge>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <MetricCard
              label="Precision@K"
              value={result.precisionAtK}
              description="Tỉ lệ ứng viên phù hợp trong K kết quả đầu tiên."
            />
            <MetricCard
              label="Recall@K"
              value={result.recallAtK}
              description="Tỉ lệ ứng viên phù hợp được đưa vào K kết quả đầu tiên."
            />
            <MetricCard
              label="NDCG@K"
              value={result.ndcgAtK}
              description="Chất lượng thứ hạng: ứng viên phù hợp hơn được xếp cao hơn."
            />
          </div>

          <Card padding="md">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted">Số mẫu đánh giá</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-ink-strong">
                  {result.sampleSize.toLocaleString('vi-VN')}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Ứng viên bị loại</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-ink-strong">
                  {result.excludedCandidates.toLocaleString('vi-VN')}
                </dd>
              </div>
            </dl>
          </Card>
        </>
      )}
    </div>
  );
}
