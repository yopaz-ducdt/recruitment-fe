import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { adminOpsApi } from '@/services/adminOpsApi';
import { extractApiErrors } from '@/utils/validation';
import { formatDateTime } from '@/utils/jobFormat';
import type {
  ModelTask,
  ModelVersionResponse,
  ModelVersionStatus,
  RegisterModelVersionRequest,
} from '@/types/adminOps';

const TASK_LABEL: Record<ModelTask, string> = {
  EXTRACTION: 'Bóc tách CV',
  EMBEDDING: 'Embedding',
  MATCHING: 'Matching',
  RECOMMENDATION: 'Recommendation',
};

const STATUS_META: Record<
  ModelVersionStatus,
  { label: string; variant: 'neutral' | 'success' | 'warning' }
> = {
  DRAFT: { label: 'Bản nháp', variant: 'neutral' },
  ACTIVE: { label: 'Đang hoạt động', variant: 'success' },
  RETIRED: { label: 'Đã thu hồi', variant: 'warning' },
};

function ModelCard({ model }: { model: ModelVersionResponse }) {
  const meta = STATUS_META[model.status];
  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold text-ink-strong">
          {model.modelName} · {model.version}
        </h2>
        <Badge variant={meta.variant}>{meta.label}</Badge>
        <Badge variant="ai">{TASK_LABEL[model.task]}</Badge>
        <span className="text-[11px] text-muted">#{model.id}</span>
      </div>
      <div className="grid gap-2 text-[12px] text-muted sm:grid-cols-2">
        <p>Artifact: {model.artifactUri || '—'}</p>
        <p>
          Embedding dimensions:{' '}
          {model.embeddingDimensions === null ? '—' : model.embeddingDimensions}
        </p>
        <p>Tạo lúc: {formatDateTime(model.createdAt)}</p>
      </div>
      {model.metrics && Object.keys(model.metrics).length > 0 && (
        <pre className="max-h-40 overflow-auto rounded-control bg-surface-muted p-2.5 text-[11px] leading-5 text-ink">
          {JSON.stringify(model.metrics, null, 2)}
        </pre>
      )}
    </Card>
  );
}

export function AdminModelVersions() {
  const [modelName, setModelName] = useState('');
  const [version, setVersion] = useState('');
  const [task, setTask] = useState<ModelTask>('MATCHING');
  const [artifactUri, setArtifactUri] = useState('');
  const [embeddingDimensions, setEmbeddingDimensions] = useState('');
  const [metricsText, setMetricsText] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [manageId, setManageId] = useState('');
  const [lastModel, setLastModel] = useState<ModelVersionResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const register = useMutation({
    mutationFn: (payload: RegisterModelVersionRequest) =>
      adminOpsApi.registerModelVersion(payload),
    onSuccess: (model) => {
      setLastModel(model);
      setManageId(String(model.id));
      setNotice(`Đã đăng ký ${model.modelName} ${model.version} ở trạng thái DRAFT.`);
      setModelName('');
      setVersion('');
      setArtifactUri('');
      setEmbeddingDimensions('');
      setMetricsText('');
    },
  });

  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ModelVersionStatus }) =>
      adminOpsApi.updateModelVersionStatus(id, { status }),
    onSuccess: (model) => {
      setLastModel(model);
      setNotice(`Đã chuyển ${model.modelName} ${model.version} sang ${model.status}.`);
    },
  });

  const actionError =
    (register.error ? extractApiErrors(register.error).generalError : null) ??
    (changeStatus.error ? extractApiErrors(changeStatus.error).generalError : null);

  const handleRegister = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!modelName.trim() || modelName.trim().length > 120) {
      setFieldError('Tên mô hình từ 1 đến 120 ký tự.');
      return;
    }
    if (!version.trim() || version.trim().length > 60) {
      setFieldError('Phiên bản từ 1 đến 60 ký tự.');
      return;
    }

    let metrics: Record<string, unknown> | undefined;
    if (metricsText.trim()) {
      try {
        const parsed: unknown = JSON.parse(metricsText);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('not an object');
        }
        metrics = parsed as Record<string, unknown>;
      } catch {
        setFieldError('Metrics phải là JSON object hợp lệ.');
        return;
      }
    }

    const dimensions = embeddingDimensions.trim() === '' ? undefined : Number(embeddingDimensions);
    if (dimensions !== undefined && (!Number.isInteger(dimensions) || dimensions <= 0)) {
      setFieldError('Số chiều embedding phải là số nguyên dương.');
      return;
    }

    setFieldError(null);
    setNotice(null);
    register.mutate({
      modelName: modelName.trim(),
      version: version.trim(),
      task,
      artifactUri: artifactUri.trim() || undefined,
      embeddingDimensions: dimensions,
      metrics,
    });
  };

  const handleStatus = (status: ModelVersionStatus) => {
    const id = Number(manageId);
    if (!Number.isInteger(id) || id <= 0) {
      setFieldError('Mã model version phải là số nguyên dương.');
      return;
    }
    setFieldError(null);
    setNotice(null);
    changeStatus.mutate({ id, status });
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Quản trị</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Model Registry</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Đăng ký phiên bản mô hình AI và quản lý vòng đời DRAFT → ACTIVE → RETIRED. Mỗi tác vụ chỉ
          có tối đa một phiên bản ACTIVE.
        </p>
      </header>

      <Alert
        type="info"
        message="Backend hiện chưa có endpoint liệt kê model version. Trang này hỗ trợ đăng ký mới và cập nhật trạng thái theo mã phiên bản."
      />
      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}
      {fieldError && <Alert type="error" message={fieldError} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <h2 className="text-base font-bold text-ink-strong">Đăng ký phiên bản mới</h2>
          <p className="mt-1 text-[13px] text-muted">
            Phiên bản mới luôn bắt đầu ở trạng thái DRAFT.
          </p>

          <form className="mt-4 space-y-4" onSubmit={handleRegister} noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Tên mô hình"
                required
                maxLength={120}
                value={modelName}
                placeholder="Ví dụ: sentence-transformers"
                onChange={(event) => setModelName(event.target.value)}
              />
              <Input
                label="Phiên bản"
                required
                maxLength={60}
                value={version}
                placeholder="Ví dụ: 2.1.0"
                onChange={(event) => setVersion(event.target.value)}
              />
              <Select
                label="Tác vụ"
                value={task}
                onChange={(event) => setTask(event.target.value as ModelTask)}
              >
                {(Object.keys(TASK_LABEL) as ModelTask[]).map((value) => (
                  <option key={value} value={value}>
                    {TASK_LABEL[value]}
                  </option>
                ))}
              </Select>
              <Input
                label="Số chiều embedding"
                type="number"
                min={1}
                step={1}
                value={embeddingDimensions}
                placeholder="Ví dụ: 768"
                onChange={(event) => setEmbeddingDimensions(event.target.value)}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Artifact URI"
                  maxLength={700}
                  value={artifactUri}
                  placeholder="s3://models/... hoặc đường dẫn nội bộ"
                  onChange={(event) => setArtifactUri(event.target.value)}
                />
              </div>
            </div>
            <Textarea
              label="Metrics (JSON, tùy chọn)"
              rows={4}
              value={metricsText}
              placeholder='{"accuracy": 0.91, "f1": 0.88}'
              onChange={(event) => setMetricsText(event.target.value)}
            />
            <Button type="submit" isLoading={register.isPending}>
              Đăng ký phiên bản
            </Button>
          </form>
        </Card>

        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-ink-strong">Quản lý theo mã</h2>
            <p className="mt-1 text-[12px] leading-5 text-muted">
              Nhập ID phiên bản để kích hoạt hoặc thu hồi.
            </p>
          </div>
          <Input
            label="Mã model version"
            type="number"
            min={1}
            step={1}
            value={manageId}
            onChange={(event) => setManageId(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              isLoading={changeStatus.isPending && changeStatus.variables?.status === 'ACTIVE'}
              onClick={() => handleStatus('ACTIVE')}
            >
              Kích hoạt
            </Button>
            <Button
              size="sm"
              variant="ghost"
              isLoading={
                changeStatus.isPending && changeStatus.variables?.status === 'RETIRED'
              }
              onClick={() => handleStatus('RETIRED')}
            >
              Thu hồi
            </Button>
          </div>

          {lastModel && (
            <div className="border-t border-line pt-4">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">
                Kết quả gần nhất
              </p>
              <div className="mt-2">
                <ModelCard model={lastModel} />
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
