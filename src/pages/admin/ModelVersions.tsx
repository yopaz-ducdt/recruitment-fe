import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { LayersIcon } from '@/components/admin/AdminIcons';
import { adminDashboardApi, adminDashboardKeys } from '@/services/adminDashboardApi';
import { adminOpsApi } from '@/services/adminOpsApi';
import { formatAdminDateTime, modelStatusMeta, modelTaskLabel } from '@/utils/adminLabels';
import { patchAdminDashboard } from '@/utils/dashboardCounts';
import { extractApiErrors } from '@/utils/validation';
import type {
  ModelTask,
  ModelVersionResponse,
  ModelVersionStatus,
  RegisterModelVersionRequest,
} from '@/types/adminOps';

const panelClass = 'rounded-panel border border-line bg-surface p-6 shadow-panel';

function ModelCard({ model }: { model: ModelVersionResponse }) {
  const meta = modelStatusMeta[model.status];
  const metrics = model.metrics ? Object.entries(model.metrics) : [];
  return (
    <div className="space-y-3 rounded-panel border border-line p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold text-ink-strong">
          {model.modelName} <span className="text-muted">· {model.version}</span>
        </p>
        <Badge variant={meta.tone}>{meta.label}</Badge>
        <Badge variant="ai">{modelTaskLabel[model.task]}</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <dt className="text-muted">Mã</dt>
        <dd className="text-ink tabular-nums">#{model.id}</dd>
        <dt className="text-muted">Số chiều vector</dt>
        <dd className="text-ink tabular-nums">{model.embeddingDimensions ?? '—'}</dd>
        <dt className="text-muted">Đường dẫn</dt>
        <dd className="break-all text-ink">{model.artifactUri || '—'}</dd>
        <dt className="text-muted">Tạo lúc</dt>
        <dd className="text-ink tabular-nums">{formatAdminDateTime(model.createdAt)}</dd>
      </dl>
      {metrics.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-control bg-surface-muted p-2.5 font-mono text-[11px]">
          {metrics.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-muted">{key}</dt>
              <dd className="break-all text-ink">{typeof value === 'object' ? JSON.stringify(value) : String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export function AdminModelVersions() {
  const queryClient = useQueryClient();
  const summaryQuery = useQuery({
    queryKey: adminDashboardKeys.all,
    queryFn: adminDashboardApi.get,
    staleTime: 5 * 60_000,
  });
  const activeMatching = summaryQuery.data?.activeMatchingModel ?? null;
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
      setNotice(`Đã đăng ký ${model.modelName} ${model.version} ở trạng thái Nháp.`);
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
      setNotice(`${model.modelName} ${model.version}: ${modelStatusMeta[model.status].label}.`);
      if (model.task === 'MATCHING') {
        patchAdminDashboard(queryClient, (data) => {
          if (model.status === 'ACTIVE') {
            return { activeMatchingModel: { id: model.id, modelName: model.modelName, version: model.version } };
          }
          return data.activeMatchingModel?.id === model.id ? { activeMatchingModel: null } : {};
        });
      }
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
        setFieldError('Tham số phải là một JSON object hợp lệ.');
        return;
      }
    }

    const dimensions = embeddingDimensions.trim() === '' ? undefined : Number(embeddingDimensions);
    if (dimensions !== undefined && (!Number.isInteger(dimensions) || dimensions <= 0)) {
      setFieldError('Số chiều vector phải là số nguyên dương.');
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
      setFieldError('Mã phiên bản phải là số nguyên dương.');
      return;
    }
    setFieldError(null);
    setNotice(null);
    changeStatus.mutate({ id, status });
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Phiên bản mô hình"
        description="Đăng ký phiên bản mô hình AI và đổi trạng thái Nháp → Đang dùng → Ngừng dùng. Mỗi nhiệm vụ chỉ có một phiên bản Đang dùng. Worker AI tự quản lý phiên bản; trang này dùng khi cần can thiệp tay."
      />

      <div className="flex flex-wrap items-center gap-3 rounded-panel border border-primary/30 bg-primary-soft px-4 py-3 text-sm">
        <LayersIcon className="size-5 text-primary" />
        <span className="text-muted">Mô hình đối sánh đang dùng:</span>
        {activeMatching ? (
          <span className="font-semibold text-ink-strong">
            {activeMatching.modelName} · {activeMatching.version}{' '}
            <span className="font-normal text-muted tabular-nums">(#{activeMatching.id})</span>
          </span>
        ) : (
          <span className="font-semibold text-ink-strong">{summaryQuery.isPending ? '…' : 'chưa có'}</span>
        )}
      </div>

      <Alert
        type="info"
        message="Backend chưa có API lấy danh sách phiên bản, nên trang này chỉ đăng ký mới và đổi trạng thái theo mã phiên bản."
      />
      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}
      {fieldError && <Alert type="error" message={fieldError} />}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className={panelClass}>
          <h2 className="text-base font-bold text-ink-strong">Đăng ký phiên bản mới</h2>
          <p className="mt-1 text-[13px] text-muted">
            Phiên bản mới luôn bắt đầu ở trạng thái Nháp.
          </p>

          <form className="mt-4 space-y-4" onSubmit={handleRegister} noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                {(Object.keys(modelTaskLabel) as ModelTask[]).map((value) => (
                  <option key={value} value={value}>
                    {modelTaskLabel[value]}
                  </option>
                ))}
              </Select>
              <Input
                label="Số chiều vector"
                type="number"
                min={1}
                step={1}
                value={embeddingDimensions}
                placeholder="Ví dụ: 768"
                onChange={(event) => setEmbeddingDimensions(event.target.value)}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Đường dẫn mô hình (artifactUri)"
                  maxLength={700}
                  value={artifactUri}
                  placeholder="s3://models/... hoặc đường dẫn nội bộ"
                  onChange={(event) => setArtifactUri(event.target.value)}
                />
              </div>
            </div>
            <Textarea
              label="Tham số (metrics, JSON, tùy chọn)"
              rows={4}
              value={metricsText}
              placeholder='{"accuracy": 0.91, "f1": 0.88}'
              onChange={(event) => setMetricsText(event.target.value)}
            />
            <Button type="submit" isLoading={register.isPending}>
              Đăng ký phiên bản
            </Button>
          </form>
        </section>

        <section className={`${panelClass} space-y-4`}>
          <div>
            <h2 className="text-base font-bold text-ink-strong">Đổi trạng thái theo mã</h2>
            <p className="mt-1 text-[12px] leading-5 text-muted">
              Muốn kích hoạt bản mới thì phải ngừng bản đang dùng trước.
            </p>
          </div>
          <Input
            label="Mã phiên bản"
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
              Ngừng dùng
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
        </section>
      </div>
    </div>
  );
}
