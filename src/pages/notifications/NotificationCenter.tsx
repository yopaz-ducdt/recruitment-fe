import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/jobs/Pagination';
import { notificationApi, notificationKeys } from '@/services/notificationApi';
import { useAuth } from '@/hooks/useAuth';
import { extractApiErrors } from '@/utils/validation';
import { formatDateTime } from '@/utils/jobFormat';
import {
  NOTIFICATION_TYPE_META,
  notificationTargetPath,
} from '@/utils/notificationFormat';
import type { NotificationResponse } from '@/types/notification';
import type { UserRole } from '@/types/auth';

const PAGE_SIZE = 20;

const SETTINGS_PATH: Record<UserRole, string> = {
  CANDIDATE: '/candidate/notifications',
  RECRUITER: '/recruiter/notifications',
  ADMIN: '/admin/notifications',
};

const ROLE_LABEL: Record<UserRole, string> = {
  CANDIDATE: 'Ứng viên',
  RECRUITER: 'Nhà tuyển dụng',
  ADMIN: 'Quản trị viên',
};

export function NotificationCenter() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: notificationKeys.list({ unread: unreadOnly, page, size: PAGE_SIZE }),
    queryFn: () =>
      notificationApi.list({ unread: unreadOnly, page, size: PAGE_SIZE }),
    placeholderData: (previous) => previous,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  };

  const markRead = useMutation({
    mutationFn: notificationApi.markRead,
    onSuccess: invalidate,
  });

  const markAllRead = useMutation({
    mutationFn: notificationApi.markAllRead,
    onSuccess: async (result) => {
      setNotice(`Đã đánh dấu ${result.updated} thông báo là đã đọc.`);
      await invalidate();
    },
  });

  const actionError =
    (markRead.error ? extractApiErrors(markRead.error).generalError : null) ??
    (markAllRead.error ? extractApiErrors(markAllRead.error).generalError : null);

  if (!user) return null;

  const openNotification = async (notification: NotificationResponse) => {
    const target = notificationTargetPath(notification, user.role);
    if (!notification.readAt) {
      try {
        await markRead.mutateAsync(notification.id);
      } catch {
        return;
      }
    }
    if (target) navigate(target);
  };

  const result = query.data;

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {ROLE_LABEL[user.role]}
          </p>
          <h1 className="mt-2 text-[26px] font-bold leading-8 text-ink-strong sm:text-3xl">
            Trung tâm thông báo
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Theo dõi đơn ứng tuyển, tin mới từ công ty đang theo dõi và kết quả job alert.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={SETTINGS_PATH[user.role]}>
            <Button size="sm" variant="outline">
              Cài đặt thông báo
            </Button>
          </Link>
          <Button
            size="sm"
            variant="ghost"
            isLoading={markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            Đánh dấu tất cả đã đọc
          </Button>
        </div>
      </header>

      {notice && <Alert type="success" message={notice} />}
      {actionError && <Alert type="error" message={actionError} />}

      <div className="flex gap-2">
        {[
          { value: false, label: 'Tất cả' },
          { value: true, label: 'Chưa đọc' },
        ].map((tab) => (
          <button
            key={String(tab.value)}
            type="button"
            onClick={() => {
              setUnreadOnly(tab.value);
              setPage(0);
            }}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              unreadOnly === tab.value
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {query.isPending ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-24 w-full rounded-panel" />
          <Skeleton className="h-24 w-full rounded-panel" />
          <Skeleton className="h-24 w-full rounded-panel" />
        </div>
      ) : query.error ? (
        <Alert type="error" message={query.error.message} />
      ) : !result || result.items.length === 0 ? (
        <Card className="py-12 text-center">
          <h2 className="text-base font-semibold text-ink-strong">
            {unreadOnly ? 'Không có thông báo chưa đọc' : 'Chưa có thông báo nào'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Thông báo mới sẽ xuất hiện khi có đơn ứng tuyển hoặc tin tuyển dụng phù hợp.
          </p>
        </Card>
      ) : (
        <>
          <div className="space-y-2.5">
            {result.items.map((notification) => {
              const meta = NOTIFICATION_TYPE_META[notification.type];
              const target = notificationTargetPath(notification, user.role);
              const unread = notification.readAt === null;

              return (
                <Card
                  key={notification.id}
                  padding="sm"
                  className={unread ? 'border-primary/30 bg-ai-soft' : ''}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {unread && (
                          <span
                            aria-label="Chưa đọc"
                            className="size-2 rounded-full bg-primary"
                          />
                        )}
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        <span className="text-[11px] text-muted">
                          {formatDateTime(notification.createdAt)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-ink-strong">
                        {notification.title}
                      </h3>
                      <p className="mt-0.5 whitespace-pre-line text-[13px] leading-6 text-ink">
                        {notification.body}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                      {unread && (
                        <Button
                          size="sm"
                          variant="ghost"
                          isLoading={
                            markRead.isPending && markRead.variables === notification.id
                          }
                          onClick={() => markRead.mutate(notification.id)}
                        >
                          Đã đọc
                        </Button>
                      )}
                      {(target || unread) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void openNotification(notification)}
                        >
                          {target ? 'Xem' : 'Đánh dấu đã đọc'}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
        </>
      )}

      {user.role !== 'ADMIN' && (
        <p className="text-center text-[12px] text-muted">
          Bạn có thể tắt thông báo trong ứng dụng tại{' '}
          <Link to={SETTINGS_PATH[user.role]} className="font-semibold text-primary hover:underline">
            cài đặt thông báo
          </Link>
          .
        </p>
      )}
    </div>
  );
}
