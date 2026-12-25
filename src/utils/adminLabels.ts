import type { AiJobStatus, AiTaskType, ModelTask, ModelVersionStatus } from '@/types/adminOps';
import type { CompanyStatus, JoinRequestStatus, MembershipRole } from '@/types/foundation';
import type { ReportStatus, ReportTargetType } from '@/types/report';

export type BadgeTone = 'neutral' | 'primary' | 'ai' | 'success' | 'warning' | 'danger';

interface StatusMeta {
  label: string;
  tone: BadgeTone;
}

export const companyStatusMeta: Record<CompanyStatus, StatusMeta> = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  VERIFIED: { label: 'Đã xác minh', tone: 'success' },
  REJECTED: { label: 'Bị từ chối', tone: 'danger' },
  SUSPENDED: { label: 'Tạm khóa', tone: 'neutral' },
};

export const joinRequestStatusMeta: Record<JoinRequestStatus, StatusMeta> = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Bị từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

export const membershipRoleLabel: Record<MembershipRole, string> = {
  OWNER: 'Chủ sở hữu',
  ADMIN: 'Quản lý',
  MEMBER: 'Thành viên',
};

export const reportStatusMeta: Record<ReportStatus, StatusMeta> = {
  OPEN: { label: 'Đang mở', tone: 'warning' },
  REVIEWING: { label: 'Đang xem xét', tone: 'primary' },
  RESOLVED: { label: 'Đã xử lý', tone: 'success' },
  DISMISSED: { label: 'Đã bác bỏ', tone: 'neutral' },
};

export const reportTargetLabel: Record<ReportTargetType, string> = {
  JOB: 'Tin tuyển dụng',
  COMPANY: 'Công ty',
  USER: 'Người dùng',
};

export const aiJobStatusMeta: Record<AiJobStatus, StatusMeta> = {
  QUEUED: { label: 'Đang chờ', tone: 'neutral' },
  RUNNING: { label: 'Đang chạy', tone: 'primary' },
  SUCCEEDED: { label: 'Thành công', tone: 'success' },
  FAILED: { label: 'Lỗi', tone: 'danger' },
};

export const aiTaskLabel: Record<AiTaskType, string> = {
  PARSE_RESUME: 'Phân tích CV',
  EMBED_RESUME: 'Tạo vector CV',
  EMBED_JOB: 'Tạo vector tin',
  MATCH: 'Đối sánh',
  MATCH_RESUME: 'Đối sánh CV',
  MATCH_JOB: 'Đối sánh tin',
};

export const modelStatusMeta: Record<ModelVersionStatus, StatusMeta> = {
  DRAFT: { label: 'Nháp', tone: 'neutral' },
  ACTIVE: { label: 'Đang dùng', tone: 'success' },
  RETIRED: { label: 'Ngừng dùng', tone: 'warning' },
};

export const modelTaskLabel: Record<ModelTask, string> = {
  EXTRACTION: 'Bóc tách',
  EMBEDDING: 'Tạo vector',
  MATCHING: 'Đối sánh',
  RECOMMENDATION: 'Gợi ý',
};

export const userRoleLabel: Record<string, string> = {
  CANDIDATE: 'Ứng viên',
  RECRUITER: 'Nhà tuyển dụng',
  ADMIN: 'Quản trị viên',
};

export const jobStatusLabel: Record<string, string> = {
  DRAFT: 'Nháp',
  PUBLISHED: 'Đang đăng',
  PAUSED: 'Tạm dừng',
  CLOSED: 'Đã đóng',
  EXPIRED: 'Hết hạn',
};

export const auditActionLabel: Record<string, string> = {
  COMPANY_VERIFIED: 'Xác minh doanh nghiệp',
  COMPANY_REJECTED: 'Từ chối doanh nghiệp',
  COMPANY_SUSPENDED: 'Tạm khóa doanh nghiệp',
  COMPANY_REACTIVATED: 'Mở khóa doanh nghiệp',
  COMPANY_JOIN_APPROVED: 'Duyệt yêu cầu tham gia công ty',
  COMPANY_JOIN_REJECTED: 'Từ chối yêu cầu tham gia công ty',
  COMPANY_MEMBER_ROLE_CHANGED: 'Đổi vai trò thành viên công ty',
  REPORT_RESOLVED: 'Xử lý báo cáo',
  REPORT_DISMISSED: 'Bác bỏ báo cáo',
  SETTING_UPDATED: 'Đổi cài đặt hệ thống',
  MODEL_VERSION_REGISTERED: 'Đăng ký phiên bản mô hình',
  MODEL_VERSION_ACTIVATED: 'Kích hoạt phiên bản mô hình',
  MODEL_VERSION_RETIRED: 'Ngừng phiên bản mô hình',
  AI_JOB_RETRIED: 'Thử lại tác vụ AI',
};

export const auditEntityLabel: Record<string, string> = {
  COMPANY: 'Doanh nghiệp',
  COMPANY_JOIN_REQUEST: 'Yêu cầu tham gia',
  COMPANY_MEMBER: 'Thành viên công ty',
  REPORT: 'Báo cáo',
  SETTING: 'Cài đặt',
  MODEL_VERSION: 'Phiên bản mô hình',
  AI_JOB: 'Tác vụ AI',
};

export const formatAdminDateTime = (value: string | null | undefined): string =>
  value
    ? new Date(value).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
