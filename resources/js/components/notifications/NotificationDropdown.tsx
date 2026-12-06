import { Bell, X } from 'lucide-react';
import { router, usePage } from '@inertiajs/react';
import { useState, useEffect, useRef, useCallback } from 'react';

type Notification = {
  id: string;
  message: string;
  thread_slug: string | null;
  thread_title: string;
  created_at: string;
  read: boolean;
};

export function NotificationDropdown() {
  const { csrf_token } = usePage().props as { csrf_token?: string };
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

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
      const data = await res.json();
      setNotifications(data);
    } catch (e) {
      console.error('Notifikasi error', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchUnread();
    }
  }, [open, fetchUnread]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (open && dropdownRef.current && !dropdownRef.current.contains(e.target as Node) && buttonRef.current && !buttonRef.current.contains(e.target as Node)) {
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
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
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
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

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
        className="flex items-center gap-2 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        aria-label="Notifikasi"
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Bell className="size-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex size-2.5 items-center justify-center rounded-full bg-red-500 p-0.5 text-white text-[10px]">
            <span className="sr-only">{unreadCount} baru</span>
            <span className="size-2 fill-current" />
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

          <div className="max-h-96 overflow-y-auto">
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
