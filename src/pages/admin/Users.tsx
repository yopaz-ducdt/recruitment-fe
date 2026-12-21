import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, type DataTableColumn } from '@/components/admin/DataTable';
import { SearchIcon } from '@/components/admin/AdminIcons';
import { StatusTabs, type StatusTab } from '@/components/admin/StatusTabs';
import { TablePagination } from '@/components/admin/TablePagination';
import { useAuth } from '@/hooks/useAuth';
import { adminApi, adminUserKeys, type AdminUserResponse } from '@/services/adminApi';
import type { UserRole, UserStatus } from '@/types/auth';
import { formatAdminDateTime, userRoleLabel } from '@/utils/adminLabels';
import { extractApiErrors } from '@/utils/validation';

const PAGE_SIZE = 10;

const ROLE_TABS: StatusTab<UserRole>[] = [
  { value: null, label: 'Tất cả' },
  { value: 'CANDIDATE', label: userRoleLabel.CANDIDATE },
  { value: 'RECRUITER', label: userRoleLabel.RECRUITER },
  { value: 'ADMIN', label: userRoleLabel.ADMIN },
];

const STATUS_OPTIONS: { value: UserStatus; label: string; description: string; tone: string; badge: 'success' | 'warning' | 'neutral' }[] = [
  {
    value: 'ACTIVE',
    label: 'Hoạt động',
    description: 'Đăng nhập và dùng hệ thống bình thường. Chọn mục này để mở khóa.',
    tone: 'bg-success',
    badge: 'success',
  },
  {
    value: 'LOCKED',
    label: 'Khóa',
    description: 'Chặn đăng nhập từ lần tiếp theo. Có thể mở khóa lại.',
    tone: 'bg-warning',
    badge: 'warning',
  },
  {
    value: 'DISABLED',
    label: 'Vô hiệu hóa',
    description: 'Ngừng tài khoản lâu dài. Dùng khi tài khoản vi phạm nghiêm trọng.',
    tone: 'bg-muted',
    badge: 'neutral',
  },
];

const statusOption = (status: UserStatus) =>
  STATUS_OPTIONS.find((option) => option.value === status) ?? STATUS_OPTIONS[0];

export const AdminUsers = () => {
  const queryClient = useQueryClient();
  const { user: me } = useAuth();
  const [role, setRole] = useState<UserRole | null>(null);
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<AdminUserResponse | null>(null);
  const [nextStatus, setNextStatus] = useState<UserStatus>('LOCKED');
  const [notice, setNotice] = useState<string | null>(null);

  const query = {
    ...(role ? { role } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(search.trim() ? { q: search.trim() } : {}),
    page,
    size: PAGE_SIZE,
  };
  const usersQuery = useQuery({
    queryKey: adminUserKeys.list(query),
    queryFn: () => adminApi.listUsers(query),
  });
  const result = usersQuery.data;

  const updateStatus = useMutation({
    mutationFn: ({ user, next }: { user: AdminUserResponse; next: UserStatus }) =>
      adminApi.updateUserStatus(user.id, next),
    onSuccess: (_, { user, next }) => {
      setEditing(null);
      setNotice(`${user.email} đã chuyển sang "${statusOption(next).label}".`);
      return queryClient.invalidateQueries({ queryKey: adminUserKeys.all });
    },
    onError: () => setEditing(null),
  });
  const actionError = updateStatus.error ? extractApiErrors(updateStatus.error).generalError : null;

  // Đổi trạng thái làm trang cuối rỗng (khi đang lọc) thì lùi về trang trước.
  if (result && page > 0 && page >= result.totalPages) {
    setPage(Math.max(0, result.totalPages - 1));
  }

  const openEditor = (user: AdminUserResponse) => {
    setNotice(null);
    updateStatus.reset();
    setNextStatus(user.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE');
    setEditing(user);
  };

  const columns: DataTableColumn<AdminUserResponse>[] = [
    {
      key: 'user',
      header: 'Tài khoản',
      cell: (user) => (
        <div className="max-w-72 min-w-0">
          <p className="truncate font-semibold text-ink-strong" title={user.email}>
            {user.email}
          </p>
          <p className="text-xs text-muted tabular-nums">
            #{user.id}
            {user.emailVerified ? '' : ' · chưa xác thực email'}
          </p>
        </div>
      ),
    },
    { key: 'role', header: 'Vai trò', cell: (user) => userRoleLabel[user.role] ?? user.role },
    {
      key: 'status',
      header: 'Trạng thái',
      cell: (user) => <Badge variant={statusOption(user.status).badge}>{statusOption(user.status).label}</Badge>,
    },
    {
      key: 'created',
      header: 'Ngày tạo',
      className: 'whitespace-nowrap text-muted tabular-nums',
      cell: (user) => formatAdminDateTime(user.createdAt),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Hành động</span>,
      className: 'text-right',
      cell: (user) =>
        // Backend không cho đổi trạng thái tài khoản quản trị viên.
        user.role === 'ADMIN' ? (
          <span className="text-xs text-muted">{user.id === me?.id ? 'Tài khoản của bạn' : 'Được bảo vệ'}</span>
        ) : (
          <Button size="sm" variant="outline" onClick={() => openEditor(user)}>
            Đổi trạng thái
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Người dùng" description="Tìm tài khoản và khóa, mở khóa hoặc vô hiệu hóa." />

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <StatusTabs
        label="Lọc theo vai trò"
        tabs={ROLE_TABS}
        value={role}
        onChange={(next) => {
          setRole(next);
          setPage(0);
        }}
      />

      <DataTable
        columns={columns}
        rows={result?.items}
        rowKey={(user) => user.id}
        loading={usersQuery.isPending}
        error={usersQuery.error?.message ?? null}
        onRetry={() => void usersQuery.refetch()}
        emptyTitle="Không có tài khoản phù hợp"
        emptyDescription="Thử bộ lọc hoặc từ khóa khác."
        toolbar={
          <div className="flex flex-wrap gap-2">
            <label className="relative block w-full max-w-sm">
              <span className="sr-only">Tìm theo email</span>
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                placeholder="Tìm theo email"
                value={search}
                onChange={(event) => {
                  setSearch(event.currentTarget.value);
                  setPage(0);
                }}
                className="h-9 w-full rounded-control border border-line bg-surface pr-3 pl-9 text-sm text-ink outline-none placeholder:text-muted-light focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </label>
            <select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as UserStatus | '');
                setPage(0);
              }}
              className="h-9 rounded-control border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-primary"
            >
              <option value="">Mọi trạng thái</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        }
        footer={
          result && (
            <TablePagination
              page={result.page}
              size={result.size}
              totalElements={result.totalElements}
              totalPages={result.totalPages}
              onChange={setPage}
            />
          )
        }
      />

      <Modal
        open={editing !== null}
        onClose={() => !updateStatus.isPending && setEditing(null)}
        title="Đổi trạng thái tài khoản"
        description={editing?.email ?? ''}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={updateStatus.isPending}>
              Hủy
            </Button>
            <Button
              variant={nextStatus === 'ACTIVE' ? 'primary' : 'danger'}
              isLoading={updateStatus.isPending}
              disabled={nextStatus === editing?.status}
              onClick={() => editing && updateStatus.mutate({ user: editing, next: nextStatus })}
            >
              Xác nhận
            </Button>
          </div>
        }
      >
        <fieldset className="space-y-2">
          <legend className="sr-only">Trạng thái mới</legend>
          {STATUS_OPTIONS.map((option) => {
            const active = option.value === nextStatus;
            return (
              <label
                key={option.value}
                className={`block cursor-pointer rounded-panel border p-3.5 transition-colors ${
                  active ? 'border-primary bg-primary-soft' : 'border-line hover:border-primary/40'
                }`}
              >
                <input
                  type="radio"
                  name="user-status"
                  value={option.value}
                  checked={active}
                  onChange={() => setNextStatus(option.value)}
                  className="sr-only"
                />
                <span className="flex items-center gap-2 text-sm font-semibold text-ink-strong">
                  <span className={`size-2 rounded-full ${option.tone}`} aria-hidden="true" />
                  {option.label}
                </span>
                <span className="mt-1 block text-xs leading-5 text-muted">{option.description}</span>
              </label>
            );
          })}
        </fieldset>
      </Modal>
    </div>
  );
};
