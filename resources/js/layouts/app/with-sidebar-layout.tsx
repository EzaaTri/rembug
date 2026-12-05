import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Bell, Bookmark, Home, LogOut, Menu, Moon, Sun, User, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown';
import { useAppearance } from '@/hooks/use-appearance';

interface WithSidebarLayoutProps {
  children: React.ReactNode;
}

type SharedProps = {
  auth: {
    user: {
      name: string;
      username: string | null;
      avatar: string | null;
    } | null;
  };
};

export default function WithSidebarLayout({ children }: WithSidebarLayoutProps) {
  const { url, props } = usePage<SharedProps>();
  const { auth } = props;
  const { appearance, updateAppearance } = useAppearance();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDark =
    appearance === 'dark' ||
    (appearance === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const userAvatar = auth?.user?.avatar ?? null;
  const userName = auth?.user?.name ?? '';

  const isHome = url === '/' || url.startsWith('/?');
  const isBookmarks = url.startsWith('/bookmarks');
  const isNotifications = url.startsWith('/notifications');
  const isProfile = url.startsWith('/profile');

  const navItems = [
    {
      label: 'Beranda',
      href: '/',
      icon: Home,
      active: isHome,
    },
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
  ];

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

      <nav aria-label="Navigasi utama" className="flex-1 space-y-1 py-2 md:py-0">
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
        <button
          onClick={() => router.post('/logout')}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        >
          <LogOut className="size-4 shrink-0" />
          <span>Logout</span>
        </button>
      </nav>
    </div>
  );

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <header className="border-border bg-background sticky top-0 z-20 border-b">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu"
            className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 place-items-center rounded-md md:hidden"
          >
            <Menu className="size-5" />
          </button>

          <Link href="/" className="flex items-center gap-2.5">
            <img src="/favicon.png" alt="Rembug" className="size-6 rounded" />
            <span className="text-[17px] font-semibold tracking-tight">Rembug</span>
          </Link>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 place-items-center rounded-md transition-colors"
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>

            {auth?.user ? (
              <>
                <NotificationDropdown />
                <Link
                  href="/profile"
                  className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-2 py-1.5 transition-colors"
                >
                  <Avatar className="size-8">
                    {userAvatar ? (
                      <AvatarImage src={userAvatar} alt={userName} />
                    ) : (
                      <AvatarFallback>{userName.charAt(0)}</AvatarFallback>
                    )}
                  </Avatar>
                </Link>
                <Button asChild size="sm">
                  <Link href="/threads/create">Buat Postingan</Link>
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-3 py-2 text-sm transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-90"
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
          <aside className="bg-background relative z-50 h-full w-64 p-3">
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Centered Shell: Sidebar + Content */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-4 px-4 sm:px-6">
        {/* Desktop Sidebar */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-48 shrink-0 pt-10 md:block">
          <SidebarNav />
        </aside>

        {/* Main Content Area */}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}