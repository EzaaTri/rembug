import { Head, Link, router } from '@inertiajs/react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { Button } from '@/components/ui/button';
import { Bell, Check, CheckCheck } from 'lucide-react';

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
};

export default function NotificationsIndex({ notifications }: Props) {
  const markAsRead = (id: string) => {
    router.patch(`/notifications/${id}/read`, {}, { preserveScroll: true });
  };

  const markAllAsRead = () => {
    router.delete('/notifications/mark-all-as-read', { preserveScroll: true });
  };

  return (
    <WithSidebarLayout>
      <Head title="Notifikasi" />

      <main className="mx-auto w-full max-w-3xl flex-1 py-5 sm:py-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

          {notifications.data.length > 0 && (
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

        <div className="rounded-xl border border-border bg-card divide-y overflow-hidden shadow-sm">
          {notifications.data.length === 0 ? (
            <div className="p-12 text-center">
              <Bell className="mx-auto size-12 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">
                Belum ada notifikasi.
              </p>
            </div>
          ) : (
            notifications.data.map((notification) => {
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
                      {new Date(notification.created_at).toLocaleDateString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>

                  {isUnread && (
                    <button
                      type="button"
                      onClick={() => markAsRead(notification.id)}
                      title="Tandai sudah dibaca"
                      className="text-muted-foreground hover:text-foreground shrink-0 rounded-md p-1.5 hover:bg-muted"
                    >
                      <Check className="size-4" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>
    </WithSidebarLayout>
  );
}
