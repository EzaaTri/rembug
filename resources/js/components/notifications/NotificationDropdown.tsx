import { Bell, X } from 'lucide-react';
import { router, usePage } from '@inertiajs/react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRealtimeNotifications } from '@/hooks/use-realtime-notifications';

type Notification = {
  id: string;
  message: string;
  thread_slug: string | null;
  thread_title: string;
  created_at: string;
  read: boolean;
};

type PageProps = {
  csrf_token?: string;
  unreadNotificationsCount?: number;
  auth?: {
    user?: {
      id: string;
    } | null;
  };
};

export function NotificationDropdown() {
  const { csrf_token, unreadNotificationsCount = 0, auth } = usePage().props as PageProps;
  const userId = auth?.user?.id;

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(unreadNotificationsCount);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setUnreadCount(unreadNotificationsCount);
  }, [unreadNotificationsCount]);

  const fetchUnread = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/notifications/unread', {
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) throw new Error('Gagal memuat notifikasi');
      const data: Notification[] = await res.json();
      data.forEach((n) => seenIdsRef.current.add(n.id));
      setNotifications(data);
      setUnreadCount((prev) => (data.length < 10 ? data.length : Math.max(prev, data.length)));
    } catch (e) {
      console.error('Notifikasi error', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useRealtimeNotifications(userId, (incoming) => {
    if (!incoming.id || seenIdsRef.current.has(incoming.id)) {
      return;
    }
    seenIdsRef.current.add(incoming.id);

    const newItem: Notification = {
      id: incoming.id,
      message: incoming.message ?? 'Anda memiliki notifikasi baru.',
      thread_slug: incoming.thread_slug ?? null,
      thread_title: incoming.thread_title ?? '',
      created_at: incoming.created_at ?? new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [newItem, ...prev.filter((n) => n.id !== newItem.id)].slice(0, 10));
    setUnreadCount((prev) => prev + 1);
  });

  useEffect(() => {
    if (open) {
      fetchUnread();
    }
  }, [open, fetchUnread]);

  // Tutup dropdown saat klik di luar area
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        open &&
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const markAsRead = async (id: string) => {
    await fetch(`/notifications/${id}/read`, {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-CSRF-TOKEN': csrf_token || '',
      },
    });
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const markAllAsRead = async () => {
    await fetch('/notifications/mark-all-as-read', {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-CSRF-TOKEN': csrf_token || '',
      },
    });
    setNotifications([]);
    setUnreadCount(0);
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
    <div className="relative" ref={dropdownRef}>
      <button
        ref={buttonRef}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="relative flex items-center gap-2 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        aria-label="Notifikasi"
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Bell className="size-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-4 h-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white">
            <span className="sr-only">{unreadCount} baru</span>
            <span aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-x-3 top-16 z-50 rounded-lg border border-border bg-card p-2 shadow-lg sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80"
          style={{ display: 'block' }}
        >
          <div className="flex items-center justify-between px-3 py-2 text-sm font-semibold border-b border-border/50">
            <span>Notifikasi</span>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs text-primary hover:text-primary/90 transition-colors"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="custom-scrollbar max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-muted-foreground text-sm">Memuat...</div>
            ) : notifications.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground text-sm">
                Tidak ada notifikasi baru
              </div>
            ) : (
              <div className="space-y-1">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (n.thread_slug) {
                        router.visit(`/threads/${n.thread_slug}`, { preserveScroll: true });
                      }
                      markAsRead(n.id);
                      setOpen(false);
                    }}
                    className="flex gap-3 p-3 rounded-md hover:bg-muted/50 cursor-pointer transition-colors group"
                  >
                    <div className="shrink-0 pt-1">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                        <Bell className="size-3.5 text-primary/60" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground leading-tight truncate">
                        {n.message}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {n.thread_title} • {formatTime(n.created_at)}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        markAsRead(n.id);
                      }}
                      className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                      title="Tandai dibaca"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-border/50 mt-2 pt-2">
            <button
              onClick={() => router.visit('/notifications')}
              className="block w-full rounded-md p-2 text-center text-sm text-primary hover:bg-muted/50 transition-colors"
            >
              Lihat semua notifikasi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
