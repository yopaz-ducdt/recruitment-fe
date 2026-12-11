export type AiJobStatus = 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';

export type AiTaskType =
  | 'PARSE_RESUME'
  | 'EMBED_RESUME'
  | 'EMBED_JOB'
  | 'MATCH'
  | 'MATCH_RESUME'
  | 'MATCH_JOB';

export interface AiJobResponse {
  id: string;
  taskType: AiTaskType;
  status: AiJobStatus;
  resumeId: number | null;
  jobId: number | null;
  attempts: number;
  maxAttempts: number;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface AdminAiJobQuery {
  status: AiJobStatus | null;
  page: number;
  size: number;
}

export interface AuditLogResponse {
  id: number;
  actorId: number | null;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminAuditLogQuery {
  entityType: string;
  entityId: string;
  actorId: string;
  page: number;
  size: number;
}

export type ModelTask = 'EXTRACTION' | 'EMBEDDING' | 'MATCHING' | 'RECOMMENDATION';

export type ModelVersionStatus = 'DRAFT' | 'ACTIVE' | 'RETIRED';

export interface ModelVersionResponse {
  id: number;
  modelName: string;
  version: string;
  task: ModelTask;
  artifactUri: string | null;
  embeddingDimensions: number | null;
  metrics: Record<string, unknown> | null;
  status: ModelVersionStatus;
  createdAt: string;
}

export interface RegisterModelVersionRequest {
  modelName: string;
  version: string;
  task: ModelTask;
  artifactUri?: string;
  embeddingDimensions?: number;
  metrics?: Record<string, unknown>;
}

export interface UpdateModelVersionStatusRequest {
  status: ModelVersionStatus;
}

export type SystemSettingValueType = 'TEXT' | 'INTEGER';

export interface SystemSettingResponse {
  key: string;
  valueType: SystemSettingValueType;
  value: string | number;
  updatedAt: string | null;
  updatedBy: number | null;
}

export interface UpdateSystemSettingRequest {
  value: string | number;
}
