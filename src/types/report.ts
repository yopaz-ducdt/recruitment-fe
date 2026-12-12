export type ReportTargetType = 'JOB' | 'COMPANY' | 'USER';

export type ReportStatus = 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED';

export interface ReportResponse {
  id: number;
  reporterId: number;
  targetType: ReportTargetType;
  targetId: number;
  reason: string;
  details: string | null;
  status: ReportStatus;
  reviewedBy: number | null;
  adminNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface CreateReportRequest {
  targetType: ReportTargetType;
  targetId: number;
  reason: string;
  details?: string;
}

export interface UpdateReportStatusRequest {
  status: ReportStatus;
  note?: string;
}

export interface AdminReportQuery {
  status: ReportStatus | null;
  page: number;
  size: number;
}
