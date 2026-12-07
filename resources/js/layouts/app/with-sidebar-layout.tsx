import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
  Bell,
  Bookmark,
  Hash,
  Home,
  LogOut,
  Menu,
  Moon,
  Plus,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown';
import { useAppearance } from '@/hooks/use-appearance';

interface WithSidebarLayoutProps {
  children: React.ReactNode;
}

type SidebarTag = {
  id: string;
  name: string;
  slug: string;
  threads_count?: number;
};

type SharedProps = {
  auth: {
    user: {
      name: string;
      username: string;
      avatar: string | null;
      role?: 'user' | 'admin' | 'superadmin';
    } | null;
  };
  sidebarTags?: SidebarTag[];
  adminPendingReportsCount?: number;
};

export default function WithSidebarLayout({ children }: WithSidebarLayoutProps) {
  const { url, props } = usePage<SharedProps>();
  const { auth, sidebarTags = [], adminPendingReportsCount = 0 } = props;
  const { appearance, updateAppearance } = useAppearance();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDark =
    appearance === 'dark' ||
    (appearance === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const userAvatar = auth?.user?.avatar ?? null;
  const userName = auth?.user?.name ?? '';
  const userHandle = auth?.user?.username ?? '';

  const queryString = url.includes('?') ? url.split('?')[1] : '';
  const activeTagSlug = new URLSearchParams(queryString).get('tag');
  const isHome = (url === '/' || url.startsWith('/?')) && !activeTagSlug;
  const isBookmarks = url.startsWith('/bookmarks');
  const isNotifications = url.startsWith('/notifications');
  const isProfile = url.startsWith('/profile');

  const isStaff = auth?.user?.role === 'admin' || auth?.user?.role === 'superadmin';

  const navItems = [
    {
      label: 'Beranda',
      href: '/',
      icon: Home,
      active: isHome,
    },
    ...(auth?.user
      ? [
          {
            label: 'Tersimpan',
            href: '/bookmarks',
            icon: Bookmark,
            active: isBookmarks,
          },
          {
            label: 'Notifikasi',
            href: '/notifications',
            icon: Bell,
            active: isNotifications,
          },
          {
            label: 'Profil',
            href: '/profile',
            icon: User,
            active: isProfile,
          },
        ]
      : []),
  ];

  const topTags = sidebarTags;

  const SidebarNav = ({ onNavigate }: { onNavigate?: () => void }) => (
    <div className="flex h-full flex-col">
      {onNavigate && (
        <div className="border-border flex h-14 items-center justify-between border-b px-4 md:hidden">
          <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5">
            <img src="/favicon.png" alt="Rembug" className="size-6 rounded" />
            <span className="text-[17px] font-semibold tracking-tight">Rembug</span>
          </Link>
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Tutup menu"
            className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-8 place-items-center rounded-md"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <nav aria-label="Navigasi utama" className="flex-1 space-y-5 overflow-y-auto p-3 md:px-0 md:py-0">
        <div className="space-y-0.5">
          <p className="text-muted-foreground/70 px-3 pb-1 text-[11px] font-medium tracking-wider uppercase">
            Menu
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  item.active
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {topTags.length > 0 && (
          <div className="space-y-0.5">
            <p className="text-muted-foreground/70 px-3 pb-1 text-[11px] font-medium tracking-wider uppercase">
              Topik Populer
            </p>
            {topTags.map((tag) => {
              const isActive = activeTagSlug === tag.slug;
              return (
                <Link
                  key={tag.id}
                  href={isActive ? '/' : `/?tag=${encodeURIComponent(tag.slug)}`}
                  onClick={onNavigate}
                  className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Hash className="size-3.5 shrink-0 opacity-70" />
                    <span className="truncate">{tag.name}</span>
                  </span>
                  {typeof tag.threads_count === 'number' && tag.threads_count > 0 && (
                    <span className="text-muted-foreground/80 shrink-0 text-[11px] tabular-nums">
                      {tag.threads_count}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        {isStaff && (
          <div className="space-y-0.5">
            <p className="text-muted-foreground/70 px-3 pb-1 text-[11px] font-medium tracking-wider uppercase">
              Moderasi
            </p>
            <Link
              href="/admin"
              onClick={onNavigate}
              className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                url.startsWith('/admin')
                  ? 'bg-muted text-foreground'
                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
              }`}
            >
              <span className="flex items-center gap-3">
                <Shield className="size-4 shrink-0" />
                <span>Panel Admin</span>
              </span>
              {adminPendingReportsCount > 0 && (
                <span className="bg-destructive text-destructive-foreground rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold tabular-nums">
                  {adminPendingReportsCount > 99 ? '99+' : adminPendingReportsCount}
                </span>
              )}
            </Link>
          </div>
        )}
      </nav>

      {/* Bottom Account / Footer Section */}
      <div className="border-border/60 mt-auto border-t p-3 md:px-0 md:pt-3 md:pb-5">
        {auth?.user ? (
          <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
            <Link
              href="/profile"
              onClick={onNavigate}
              className="flex min-w-0 flex-1 items-center gap-2.5 hover:opacity-85 transition-opacity"
            >
              <Avatar className="size-8 shrink-0">
                {userAvatar ? (
                  <AvatarImage src={userAvatar} alt={userName} className="object-cover" />
                ) : (
                  <AvatarFallback className="text-xs font-medium">{userName.charAt(0)}</AvatarFallback>
                )}
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-foreground">{userName}</p>
                <p className="truncate text-[11px] text-muted-foreground">@{userHandle}</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                router.post('/logout');
              }}
              title="Keluar"
              aria-label="Keluar"
              className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-8 shrink-0 place-items-center rounded-md transition-colors"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2 px-1">
            <p className="text-muted-foreground text-xs leading-relaxed">
              Masuk untuk membuat utas dan menyimpan topik favorit.
            </p>
            <div className="flex gap-2">
              <Button asChild size="sm" variant="outline" className="flex-1 text-xs">
                <Link href="/login" onClick={onNavigate}>
                  Masuk
                </Link>
              </Button>
              <Button asChild size="sm" className="flex-1 text-xs">
                <Link href="/register" onClick={onNavigate}>
                  Daftar
                </Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <header className="border-border bg-background sticky top-0 z-20 border-b">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu"
            className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 shrink-0 place-items-center rounded-md md:hidden"
          >
            <Menu className="size-5" />
          </button>

          <Link href="/" className="flex shrink-0 items-center gap-2">
            <img src="/favicon.png" alt="Rembug" className="size-6 rounded" />
            <span className="text-[17px] font-semibold tracking-tight">Rembug</span>
          </Link>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 shrink-0 place-items-center rounded-md transition-colors"
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>

            {auth?.user ? (
              <>
                <NotificationDropdown />
                <Link
                  href="/profile"
                  className="text-muted-foreground hover:bg-muted hover:text-foreground shrink-0 rounded-md p-1 transition-colors sm:px-2 sm:py-1.5"
                >
                  <Avatar className="size-8">
                    {userAvatar ? (
                      <AvatarImage src={userAvatar} alt={userName} className="object-cover" />
                    ) : (
                      <AvatarFallback>{userName.charAt(0)}</AvatarFallback>
                    )}
                  </Avatar>
                </Link>
                <Button asChild size="sm" className="shrink-0 gap-1 px-2.5 sm:px-3">
                  <Link href="/threads/create" aria-label="Buat Utas">
                    <Plus className="size-4 sm:hidden" />
                    <span className="hidden sm:inline">Buat Utas</span>
                    <span className="sm:hidden">Buat</span>
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-2.5 py-1.5 text-sm transition-colors sm:px-3 sm:py-2"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="bg-primary text-primary-foreground rounded-md px-2.5 py-1.5 text-sm font-medium transition-opacity hover:opacity-90 sm:px-3"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="bg-background border-border relative z-50 h-full w-[min(80vw,16rem)] border-r shadow-xl">
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Centered Shell: Sidebar + Content */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 sm:px-6">
        {/* Desktop Sidebar */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-52 shrink-0 pt-6 md:block">
          <SidebarNav />
        </aside>

        {/* Main Content Area */}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
