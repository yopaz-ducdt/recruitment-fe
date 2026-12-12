import { apiClient } from './apiClient';
import { unwrap } from './apiHelpers';
import type { PageResponse } from '@/types/api';
import type {
  AdminReportQuery,
  CreateReportRequest,
  ReportResponse,
  UpdateReportStatusRequest,
} from '@/types/report';

export const reportKeys = {
  all: ['reports'] as const,
  adminLists: () => [...reportKeys.all, 'admin-list'] as const,
  adminList: (query: AdminReportQuery) => [...reportKeys.adminLists(), query] as const,
};

export const reportApi = {
  /** POST /api/reports */
  create: async (payload: CreateReportRequest): Promise<ReportResponse> =>
    unwrap(await apiClient.post('/reports', payload)),

  /** GET /api/admin/reports */
  adminList: async (query: AdminReportQuery): Promise<PageResponse<ReportResponse>> =>
    unwrap(
      await apiClient.get('/admin/reports', {
        params: {
          ...(query.status ? { status: query.status } : {}),
          page: query.page,
          size: query.size,
        },
      }),
    ),

  /** PATCH /api/admin/reports/{id} */
  handle: async (id: number, payload: UpdateReportStatusRequest): Promise<ReportResponse> =>
    unwrap(await apiClient.patch(`/admin/reports/${id}`, payload)),
};
