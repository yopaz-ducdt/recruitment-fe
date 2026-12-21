import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  AdminAiJobQuery,
  AdminAuditLogQuery,
  AiJobResponse,
  AuditLogResponse,
  ModelVersionResponse,
  RegisterModelVersionRequest,
  SystemSettingResponse,
  UpdateModelVersionStatusRequest,
  UpdateSystemSettingRequest,
} from '@/types/adminOps';

export const adminOpsKeys = {
  all: ['admin-ops'] as const,
  auditLogs: (query: AdminAuditLogQuery) => [...adminOpsKeys.all, 'audit-logs', query] as const,
  aiJobs: (query: AdminAiJobQuery) => [...adminOpsKeys.all, 'ai-jobs', query] as const,
  settings: () => [...adminOpsKeys.all, 'settings'] as const,
  modelVersions: (page: number) => [...adminOpsKeys.all, 'model-versions', page] as const,
};

export const adminOpsApi = {
  /** GET /api/admin/audit-logs */
  auditLogs: async (query: AdminAuditLogQuery): Promise<PageResponse<AuditLogResponse>> =>
    unwrap(
      await apiClient.get('/admin/audit-logs', {
        params: {
          ...(query.entityType.trim() ? { entityType: query.entityType.trim() } : {}),
          ...(query.entityId.trim() ? { entityId: query.entityId.trim() } : {}),
          ...(query.actorId.trim() ? { actorId: query.actorId.trim() } : {}),
          page: query.page,
          size: query.size,
        },
      }),
    ),

  /** GET /api/admin/ai-jobs */
  aiJobs: async (query: AdminAiJobQuery): Promise<PageResponse<AiJobResponse>> =>
    unwrap(
      await apiClient.get('/admin/ai-jobs', {
        params: {
          ...(query.status ? { status: query.status } : {}),
          page: query.page,
          size: query.size,
        },
      }),
    ),

  /** POST /api/admin/ai-jobs/{id}/retry */
  retryAiJob: async (id: string): Promise<AiJobResponse> =>
    unwrap(await apiClient.post(`/admin/ai-jobs/${id}/retry`)),

  /** POST /api/admin/ai-jobs/retry-failed */
  retryFailedAiJobs: async (): Promise<{ retried: number; remaining: number }> =>
    unwrap(await apiClient.post('/admin/ai-jobs/retry-failed')),

  /** GET /api/admin/settings */
  settings: async (): Promise<SystemSettingResponse[]> =>
    unwrap(await apiClient.get('/admin/settings')),

  /** PUT /api/admin/settings/{key} */
  updateSetting: async (
    key: string,
    payload: UpdateSystemSettingRequest,
  ): Promise<SystemSettingResponse> =>
    unwrap(await apiClient.put(`/admin/settings/${key}`, payload)),

  /** GET /api/admin/model-versions */
  modelVersions: async (page: number, size: number): Promise<PageResponse<ModelVersionResponse>> =>
    unwrap(await apiClient.get('/admin/model-versions', { params: { page, size } })),

  /** POST /api/admin/model-versions */
  registerModelVersion: async (
    payload: RegisterModelVersionRequest,
  ): Promise<ModelVersionResponse> =>
    unwrap(await apiClient.post('/admin/model-versions', payload)),

  /** PATCH /api/admin/model-versions/{id}/status */
  updateModelVersionStatus: async (
    id: number,
    payload: UpdateModelVersionStatusRequest,
  ): Promise<ModelVersionResponse> =>
    unwrap(await apiClient.patch(`/admin/model-versions/${id}/status`, payload)),
};
