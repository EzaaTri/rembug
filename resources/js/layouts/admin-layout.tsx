import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    FileText,
    Flag,
    History,
    LayoutDashboard,
    Menu,
    MessageSquare,
    Moon,
    Shield,
    ShieldCheck,
    Sun,
    Tag,
    Users,
    X,
} from 'lucide-react';
import { ReactNode, useState } from 'react';

type AdminLayoutProps = {
    title: string;
    children: ReactNode;
};

type AdminPageProps = SharedData & {
    flash?: {
        status?: string | null;
    };
    errors?: Record<string, string>;
    adminPendingReportsCount?: number;
};

export default function AdminLayout({ title, children }: AdminLayoutProps) {
    const { url, props } = usePage<AdminPageProps>();
    const { auth, flash, errors, adminPendingReportsCount = 0 } = props;
    const { appearance, updateAppearance } = useAppearance();
    const getInitials = useInitials();
    const [mobileOpen, setMobileOpen] = useState(false);

    const isSuperAdmin = auth.user.role === 'superadmin';
    const isDark =
        appearance === 'dark' ||
        (appearance === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    const errorMessages = errors ? Object.values(errors).filter(Boolean) : [];

    const navItems = [
        { label: 'Ringkasan', href: '/admin', icon: LayoutDashboard, active: url === '/admin' || url === '/admin/' },
        {
            label: 'Laporan',
            href: '/admin/reports',
            icon: Flag,
            active: url.startsWith('/admin/reports'),
            badge: adminPendingReportsCount > 0 ? adminPendingReportsCount : undefined,
        },
        { label: 'Utas', href: '/admin/threads', icon: FileText, active: url.startsWith('/admin/threads') },
        { label: 'Komentar', href: '/admin/comments', icon: MessageSquare, active: url.startsWith('/admin/comments') },
        { label: 'Tag', href: '/admin/tags', icon: Tag, active: url.startsWith('/admin/tags') },
        { label: 'Pengguna', href: '/admin/users', icon: Users, active: url.startsWith('/admin/users') },
        ...(isSuperAdmin
            ? [
                  {
                      label: 'Log Aktivitas',
                      href: '/admin/activity-logs',
                      icon: History,
                      active: url.startsWith('/admin/activity-logs'),
                  },
              ]
            : []),
    ];

    const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => (
        <div className="flex h-full flex-col gap-4">
            {onNavigate && (
                <div className="border-border flex h-14 items-center justify-between border-b px-4 md:hidden">
                    <span className="font-semibold">Panel Admin</span>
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

            <nav aria-label="Navigasi admin" className="flex-1 space-y-1 px-2 md:px-0">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                item.active
                                    ? 'bg-muted text-foreground'
                                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                            }`}
                        >
                            <span className="flex items-center gap-3">
                                <Icon className="size-4 shrink-0" />
                                <span>{item.label}</span>
                            </span>
                            {item.badge !== undefined && (
                                <span className="bg-destructive text-destructive-foreground rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums">
                                    {item.badge > 99 ? '99+' : item.badge}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            <div className="border-border/60 border-t px-2 pt-4 md:px-0">
                <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground w-full justify-start">
                    <Link href="/" onClick={onNavigate}>
                        <ArrowLeft className="mr-2 size-4" />
                        Kembali ke Rembug
                    </Link>
                </Button>
            </div>
        </div>
    );

    return (
        <div className="bg-background text-foreground flex min-h-screen flex-col">
            <Head title={`Admin — ${title}`} />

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

                    <Link href="/admin" className="flex min-w-0 items-center gap-2">
                        <img src="/favicon.png" alt="Rembug" className="size-6 shrink-0 rounded" />
                        <span className="text-[17px] font-semibold tracking-tight">Rembug</span>
                        <span className="bg-muted text-muted-foreground inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium sm:px-2.5 sm:text-xs">
                            {isSuperAdmin ? <ShieldCheck className="size-3.5" /> : <Shield className="size-3.5" />}
                            {isSuperAdmin ? 'Superadmin' : 'Admin'}
                        </span>
                    </Link>

                    <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                        <button
                            type="button"
                            onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                            className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 place-items-center rounded-md transition-colors"
                        >
                            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                        </button>

                        <Link href="/profile" className="flex items-center gap-2 rounded-full">
                            <Avatar className="size-8">
                                {auth.user.avatar && <AvatarImage src={auth.user.avatar} alt={auth.user.name} className="object-cover" />}
                                <AvatarFallback className="text-xs font-medium">{getInitials(auth.user.name)}</AvatarFallback>
                            </Avatar>
                        </Link>
                    </div>
                </div>
            </header>

            {mobileOpen && (
                <div className="fixed inset-0 z-40 md:hidden">
                    <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
                    <aside className="bg-background border-border fixed inset-y-0 left-0 z-50 w-[min(80vw,16rem)] border-r pb-4 shadow-xl">
                        <SidebarContent onNavigate={() => setMobileOpen(false)} />
                    </aside>
                </div>
            )}

            <div className="mx-auto flex w-full max-w-7xl flex-1 gap-8 px-4 py-5 sm:px-6 sm:py-6">
                <aside className="hidden w-56 shrink-0 md:block">
                    <div className="sticky top-20">
                        <SidebarContent />
                    </div>
                </aside>

                <main className="min-w-0 flex-1 space-y-6">
                    {flash?.status && (
                        <div className="border-border bg-muted/50 rounded-xl border px-4 py-3 text-sm font-medium text-green-600 dark:text-green-400">
                            {flash.status}
                        </div>
                    )}
                    {errorMessages.length > 0 && (
                        <div className="border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium">
                            <AlertCircle className="mt-0.5 size-4 shrink-0" />
                            <div className="space-y-0.5">
                                {errorMessages.map((msg, idx) => (
                                    <p key={idx}>{msg}</p>
                                ))}
                            </div>
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
