import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/threads/Pagination';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { useRealtimeNotifications } from '@/hooks/use-realtime-notifications';

type NotificationItem = {
  id: string;
  data: {
    message?: string;
    thread_slug?: string;
    thread_title?: string;
    bookmarker_name?: string;
  };
  read_at: string | null;
  created_at: string;
};

type Paginated<T> = {
  data: T[];
  total: number;
  current_page: number;
  last_page: number;
  prev_page_url: string | null;
  next_page_url: string | null;
};

type Props = {
  notifications: Paginated<NotificationItem>;
  filter?: 'all' | 'unread';
  unreadCount?: number;
};

export default function NotificationsIndex({ notifications, filter = 'all', unreadCount = 0 }: Props) {
  const { auth } = usePage().props as { auth?: { user?: { id: string } | null } };
  const [items, setItems] = useState<NotificationItem[]>(notifications.data);

  useEffect(() => {
    setItems(notifications.data);
  }, [notifications.data]);

  useRealtimeNotifications(auth?.user?.id, (incoming) => {
    if (notifications.current_page !== 1 || !incoming.id) return;

    const newNotification: NotificationItem = {
      id: incoming.id,
      data: {
        message: incoming.message,
        thread_slug: incoming.thread_slug ?? undefined,
        thread_title: incoming.thread_title,
      },
      read_at: null,
      created_at: incoming.created_at ?? new Date().toISOString(),
    };

    setItems((prev) => {
      if (prev.some((item) => item.id === newNotification.id)) {
        return prev;
      }
      return [newNotification, ...prev];
    });
  });

  const markAsRead = (id: string) => {
    router.patch(`/notifications/${id}/read`, {}, { preserveScroll: true });
  };

  const markAllAsRead = () => {
    router.delete('/notifications/mark-all-as-read', { preserveScroll: true });
  };

  const deleteNotification = (id: string) => {
    router.delete(`/notifications/${id}`, { preserveScroll: true });
  };

  const switchFilter = (nextFilter: 'all' | 'unread') => {
    router.get('/notifications', nextFilter === 'unread' ? { filter: 'unread' } : {}, {
      preserveScroll: true,
    });
  };

  return (
    <WithSidebarLayout>
      <Head title="Notifikasi" />

      <main className="mx-auto w-full max-w-3xl flex-1 py-5 sm:py-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Bell className="size-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Notifikasi</h1>
              <p className="text-muted-foreground text-sm">
                Aktivitas terbaru pada utas dan akun Anda.
              </p>
            </div>
          </div>

          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={markAllAsRead}
              className="w-fit gap-2 self-start sm:self-auto"
            >
              <CheckCheck className="size-4" />
              Tandai Semua Dibaca
            </Button>
          )}
        </div>

        <div className="mb-4 flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => switchFilter('all')}
          >
            Semua
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === 'unread' ? 'default' : 'outline'}
            onClick={() => switchFilter('unread')}
            className="gap-1.5"
          >
            Belum Dibaca
            {unreadCount > 0 && (
              <span className="rounded-full bg-background/20 px-1.5 py-0.5 text-[11px] font-semibold">
                {unreadCount}
              </span>
            )}
          </Button>
        </div>

        <div className="rounded-xl border border-border bg-card divide-y overflow-hidden shadow-sm">
          {items.length === 0 ? (
            <div className="p-12 text-center">
              <Bell className="mx-auto size-12 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">
                {filter === 'unread' ? 'Tidak ada notifikasi yang belum dibaca.' : 'Belum ada notifikasi.'}
              </p>
            </div>
          ) : (
            items.map((notification) => {
              const isUnread = !notification.read_at;
              const threadSlug = notification.data.thread_slug;

              return (
                <div
                  key={notification.id}
                  className={`flex items-start justify-between gap-4 p-4 sm:p-5 transition-colors ${
                    isUnread ? 'bg-muted/40 font-medium' : 'hover:bg-muted/20'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {threadSlug ? (
                      <Link
                        href={`/threads/${threadSlug}`}
                        onClick={() => {
                          if (isUnread) markAsRead(notification.id);
                        }}
                        className="text-sm text-foreground hover:underline line-clamp-2"
                      >
                        {notification.data.message || 'Anda memiliki notifikasi baru.'}
                      </Link>
                    ) : (
                      <p className="text-sm text-foreground">
                        {notification.data.message || 'Anda memiliki notifikasi baru.'}
                      </p>
                    )}
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {new Date(notification.created_at).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {isUnread && (
                      <button
                        type="button"
                        onClick={() => markAsRead(notification.id)}
                        title="Tandai sudah dibaca"
                        className="text-muted-foreground hover:text-foreground rounded-md p-1.5 hover:bg-muted"
                      >
                        <Check className="size-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteNotification(notification.id)}
                      title="Hapus notifikasi"
                      className="text-muted-foreground hover:text-destructive rounded-md p-1.5 hover:bg-muted"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <Pagination
          currentPage={notifications.current_page}
          lastPage={notifications.last_page}
          prevPageUrl={notifications.prev_page_url}
          nextPageUrl={notifications.next_page_url}
        />
      </main>
    </WithSidebarLayout>
  );
}
