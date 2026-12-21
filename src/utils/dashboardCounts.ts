import type { QueryClient } from '@tanstack/react-query';
import { adminDashboardKeys } from '@/services/adminDashboardApi';
import { recruiterDashboardKeys } from '@/services/recruiterDashboardApi';
import type { AdminDashboardResponse } from '@/types/adminDashboard';
import type { JobStatus } from '@/types/job';
import type { RecruiterDashboardResponse } from '@/types/recruiterDashboard';

/*
 * Backend cache số thống kê 5 phút, nên sau thao tác không tải lại được số mới.
 * Các hàm ở đây sửa trực tiếp dữ liệu đang có trên trình duyệt theo trạng thái vừa đổi.
 */

/** Chuyển một đơn vị từ trạng thái `from` (null: bản ghi mới) sang `to`. */
export const moveCount = (counts: Record<string, number>, from: string | null, to: string): Record<string, number> => {
  if (from === to) return counts;
  const next = { ...counts, [to]: (counts[to] ?? 0) + 1 };
  if (from) next[from] = Math.max(0, (next[from] ?? 0) - 1);
  return next;
};

export const patchAdminDashboard = (
  queryClient: QueryClient,
  patch: (data: AdminDashboardResponse) => Partial<AdminDashboardResponse>,
) => {
  queryClient.setQueryData<AdminDashboardResponse>(adminDashboardKeys.all, (data) => data && { ...data, ...patch(data) });
};

export const patchRecruiterJobStatus = (
  queryClient: QueryClient,
  job: { id: number; title: string; status: JobStatus },
  from: JobStatus | null,
) => {
  queryClient.setQueryData<RecruiterDashboardResponse>(recruiterDashboardKeys.all, (data) => {
    if (!data) return data;
    return {
      ...data,
      jobsByStatus: moveCount(data.jobsByStatus, from, job.status),
      jobs: from
        ? data.jobs.map((item) => (item.jobId === job.id ? { ...item, status: job.status } : item))
        : [{ jobId: job.id, title: job.title, status: job.status, applicationCount: 0 }, ...data.jobs],
    };
  });
};

export const patchRecruiterApplicationStatus = (queryClient: QueryClient, from: string, to: string) => {
  queryClient.setQueryData<RecruiterDashboardResponse>(
    recruiterDashboardKeys.all,
    (data) => data && { ...data, applicationsByStatus: moveCount(data.applicationsByStatus, from, to) },
  );
};
