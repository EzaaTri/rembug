import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Bell, CheckCircle, Circle, X } from 'lucide-react';

type Notification = {
    id: string;
    type: string;
    data: {
        thread_slug: string;
        thread_title: string;
        message: string;
        [key: string]: unknown;
    };
    read_at: string | null;
    created_at: string;
};

type Props = {
    notifications: {
        data: Notification[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        next_page_url?: string;
        prev_page_url?: string;
    };
};

export default function NotificationsIndex({ notifications }: Props) {
    const unreadCount = notifications.data.filter(n => n.read_at === null).length;

    const markAsRead = (id: string) => {
        router.patch(`/notifications/${id}/read`, {}, {
            preserveScroll: true,
        });
    };

    const markAllAsRead = () => {
        router.delete('/notifications/mark-all-as-read', {
            preserveScroll: true,
        });
    };

    const formatTime = (dateStr: string) => {
        const date = new Date(dateStr);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Baru saja';
        if (diffMins < 60) return `${diffMins} menit yang lalu`;
        if (diffHours < 24) return `${diffHours} jam yang lalu`;
        if (diffDays < 7) return `${diffDays} hari yang lalu`;
        return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    return (
        <WithSidebarLayout>
            <Head title="Notifikasi" />

            <div className="flex h-full flex-col gap-6 p-4 sm:p-6">
                {/* Header Notifikasi */}
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-3">
                            <Bell className="size-8" />
                            Notifikasi
                            <span className="text-sm font-normal text-muted-foreground">
                                ({unreadCount} belum dibaca)
                            </span>
                        </h1>
                        <p className="mt-1 text-muted-foreground">Anda akan menerima notifikasi di sini.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                            <button
                                onClick={markAllAsRead}
                                className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                            >
                                <CheckCircle className="size-4" />
                                Tandai Semua Dibaca
                            </button>
                        )}
                    </div>
                </div>

                {/* Daftar Notifikasi */}
                {notifications.data.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-lg border bg-card p-12 text-center">
                        <div className="rounded-full bg-primary/10 p-4">
                            <Bell className="size-12 text-primary/60" />
                        </div>
                        <h3 className="mt-6 text-xl font-semibold">Tidak ada notifikasi</h3>
                        <p className="mt-2 text-muted-foreground max-w-sm">
                            Notifikasi akan muncul di sini saat ada aktivitas pada thread Anda.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {notifications.data.map((notification) => {
                            const isRead = notification.read_at !== null;
                            return (
                                <div
                                    key={notification.id}
                                    className={`group relative flex gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/50 ${
                                        isRead ? 'bg-card' : 'bg-card border-primary/20'
                                    }`}
                                >
                                    <div className="shrink-0 pt-1">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                                            {isRead ? (
                                                <CheckCircle className="size-5 text-primary/60" />
                                            ) : (
                                                <Circle className="size-5 text-primary" />
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p
                                            className={`text-sm ${
                                                isRead ? 'text-muted-foreground' : 'font-medium'
                                            }`}
                                        >
                                            {notification.data.message}
                                        </p>
                                        <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                                            <Link
                                                href={`/threads/${notification.data.thread_slug}`}
                                                className="font-medium hover:underline"
                                            >
                                                {notification.data.thread_title}
                                            </Link>
                                            <span>•</span>
                                            <span>{formatTime(notification.created_at)}</span>
                                        </div>
                                    </div>
                                    {!isRead && (
                                        <button
                                            onClick={() => markAsRead(notification.id)}
                                            className="absolute top-4 right-4 p-2 rounded-full hover:bg-muted/50 transition-colors"
                                            title="Tandai dibaca"
                                        >
                                            <X className="size-4" />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {notifications.total > notifications.per_page && (
                    <div className="flex items-center justify-center gap-2">
                        {notifications.prev_page_url && (
                            <Link
                                href={notifications.prev_page_url}
                                className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
                            >
                                &larr; Sebelumnya
                            </Link>
                        )}
                        {notifications.next_page_url && (
                            <Link
                                href={notifications.next_page_url}
                                className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
                            >
                                Lanjut &rarr;
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </WithSidebarLayout>
    );
}
