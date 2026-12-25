import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { useRecruiterProfile } from '@/hooks/useRecruiterProfile';
import { foundationApi, foundationKeys } from '@/services/foundationApi';
import type { CompanyMemberResponse, MembershipRole, UpdateMemberRoleRequest } from '@/types/foundation';
import { membershipRoleLabel, type BadgeTone } from '@/utils/adminLabels';
import { extractApiErrors } from '@/utils/validation';

const roleTone: Record<MembershipRole, BadgeTone> = {
  OWNER: 'primary',
  ADMIN: 'warning',
  MEMBER: 'neutral',
};

/** The role a member gets when the owner presses the button in their row. */
const nextRole = (member: CompanyMemberResponse): UpdateMemberRoleRequest['role'] =>
  member.membershipRole === 'ADMIN' ? 'MEMBER' : 'ADMIN';

export function CompanyMembers() {
  const queryClient = useQueryClient();
  const { canManageCompany, profile, role, query: profileQuery } = useRecruiterProfile();
  const [changing, setChanging] = useState<CompanyMemberResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const isOwner = role === 'OWNER';

  const membersQuery = useQuery({
    queryKey: foundationKeys.companyMembers(),
    queryFn: foundationApi.getCompanyMembers,
    enabled: canManageCompany,
  });

  const changeRole = useMutation({
    mutationFn: (member: CompanyMemberResponse) =>
      foundationApi.updateMemberRole(member.userId, { role: nextRole(member) }),
    onSuccess: async (member) => {
      setChanging(null);
      setActionError(null);
      setNotice(
        member.membershipRole === 'ADMIN'
          ? `${member.fullName} đã là quản lý của công ty.`
          : `${member.fullName} đã trở lại vai trò thành viên.`,
      );
      await queryClient.invalidateQueries({ queryKey: foundationKeys.companyMembers() });
    },
    onError: (error) => {
      setChanging(null);
      setNotice(null);
      setActionError(extractApiErrors(error).generalError ?? 'Không đổi được vai trò.');
    },
  });

  if (!profileQuery.isPending && !canManageCompany) {
    return (
      <div className="space-y-5">
        <AdminPageHeader title="Thành viên công ty" />
        <Alert type="info" message="Chỉ chủ sở hữu hoặc quản lý công ty mới xem được danh sách thành viên." />
      </div>
    );
  }

  const columns: DataTableColumn<CompanyMemberResponse>[] = [
    {
      key: 'member',
      header: 'Thành viên',
      // Takes the space the other columns leave and truncates, so a long title or email never hides them.
      className: 'w-full max-w-0',
      cell: (member) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary uppercase">
            {member.fullName.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-strong">
              {member.fullName}
              {member.userId === profile?.userId && <span className="font-normal text-muted"> (bạn)</span>}
            </p>
            <p className="truncate text-xs text-muted" title={`${member.jobTitle || 'Chưa có chức vụ'} · ${member.email}`}>
              {member.jobTitle || 'Chưa có chức vụ'} · {member.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Vai trò',
      cell: (member) => (
        <Badge variant={roleTone[member.membershipRole]}>{membershipRoleLabel[member.membershipRole]}</Badge>
      ),
    },
    {
      key: 'joined',
      header: 'Ngày tham gia',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (member) => new Date(member.joinedAt).toLocaleDateString('vi-VN'),
    },
  ];
  if (isOwner) {
    columns.push({
      key: 'actions',
      header: <span className="sr-only">Hành động</span>,
      className: 'text-right',
      cell: (member) =>
        member.membershipRole === 'OWNER' ? null : (
          <Button size="sm" variant="outline" onClick={() => setChanging(member)}>
            {member.membershipRole === 'ADMIN' ? 'Chuyển về thành viên' : 'Đặt làm quản lý'}
          </Button>
        ),
    });
  }

  const promoting = changing?.membershipRole === 'MEMBER';

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Thành viên công ty"
        description="Chủ sở hữu và quản lý xử lý mọi tin của công ty, thành viên chỉ xử lý tin do mình đăng. Chỉ chủ sở hữu đổi được vai trò."
      />

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <DataTable
        columns={columns}
        rows={membersQuery.data}
        rowKey={(member) => member.userId}
        loading={membersQuery.isPending}
        error={membersQuery.error?.message ?? null}
        onRetry={() => void membersQuery.refetch()}
        emptyTitle="Chưa có thành viên"
      />

      <Modal
        open={changing !== null}
        onClose={() => !changeRole.isPending && setChanging(null)}
        title={promoting ? 'Đặt làm quản lý' : 'Chuyển về thành viên'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setChanging(null)} disabled={changeRole.isPending}>
              Hủy
            </Button>
            <Button isLoading={changeRole.isPending} onClick={() => changing && changeRole.mutate(changing)}>
              {promoting ? 'Đặt làm quản lý' : 'Chuyển về thành viên'}
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-ink">
          {promoting
            ? `${changing?.fullName} sẽ sửa được hồ sơ công ty, duyệt yêu cầu tham gia và xử lý mọi tin, đơn ứng tuyển của công ty.`
            : `${changing?.fullName} sẽ chỉ còn xử lý tin và đơn ứng tuyển do mình đăng.`}
        </p>
      </Modal>
    </div>
  );
}
