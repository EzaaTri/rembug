import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Lock, MessageSquare, Moon, Pin, Sun } from 'lucide-react';

type Thread = {
    id: number;
    title: string;
    slug: string;
    is_pinned: boolean;
    is_locked: boolean;
    comments_count: number;
    votes_count: number;
    views_count: number;
    last_activity_at: string | null;
    user: { id: number; name: string; username: string | null };
    category: { id: number; name: string; slug: string };
};

type Category = { id: number; name: string; slug: string; threads_count: number };

type Paginated<T> = {
    data: T[];
    total: number;
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type Props = {
    threads: Paginated<Thread>;
    categories: Category[];
    activeCategory: string | null;
};

type SharedProps = {
    auth: { user: { name: string; username: string | null } | null };
};

const relative = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' });

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

// Warna avatar deterministik dari id user — lembut, tetap kontras di light & dark.
const AVATAR_TONES = [
    'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
    'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
    'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
    'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300',
];

// Nama tampilan kategori (hanya di UI, data backend tidak diubah).
function categoryDisplayName(name: string): string {
    return name === 'Pengumuman' ? 'Postingan' : name;
}

function timeAgo(value: string | null): string | null {
    if (!value) return null;

    const timestamp = new Date(value).getTime();
    if (Number.isNaN(timestamp)) return null;

    const diff = timestamp - Date.now();
    const distance = Math.abs(diff);

    if (distance < MINUTE) return 'baru saja';
    if (distance < HOUR) return relative.format(Math.round(diff / MINUTE), 'minute');
    if (distance < DAY) return relative.format(Math.round(diff / HOUR), 'hour');
    if (distance < WEEK) return relative.format(Math.round(diff / DAY), 'day');

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function fullDate(value: string | null): string | undefined {
    if (!value) return undefined;

    return new Date(value).toLocaleString('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short',
    });
}

function CategoryNav({
    categories,
    activeCategory,
    total,
    variant,
}: {
    categories: Category[];
    activeCategory: string | null;
    total: number;
    variant: 'chips' | 'list';
}) {
    const items = [{ id: 0, name: 'Semua', slug: '', threads_count: total }, ...categories];

    if (variant === 'chips') {
        return (
            <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1.5 sm:-mx-8 sm:px-8 lg:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {items.map((category) => {
                    const active = category.slug === (activeCategory ?? '');
                    const href = category.slug ? `/?category=${category.slug}` : '/';

                    return (
                        <Link
                            key={category.id}
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'shrink-0 rounded-full border px-3 py-2 text-sm whitespace-nowrap transition-colors sm:py-1.5',
                                active
                                    ? 'border-foreground bg-foreground text-background'
                                    : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                            )}
                        >
                            {categoryDisplayName(category.name)}
                        </Link>
                    );
                })}
            </div>
        );
    }

    return (
        <ul className="space-y-0.5">
            {items.map((category) => {
                const active = category.slug === (activeCategory ?? '');
                const href = category.slug ? `/?category=${category.slug}` : '/';

                return (
                    <li key={category.id}>
                        <Link
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'flex items-baseline justify-between gap-3 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                                active ? 'bg-muted text-foreground font-medium' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                            )}
                        >
                            <span className="truncate">{categoryDisplayName(category.name)}</span>
                            <span className="text-muted-foreground text-xs tabular-nums">{category.threads_count}</span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}

function ThreadRow({ thread, initials }: { thread: Thread; initials: string }) {
    const activity = timeAgo(thread.last_activity_at);
    const author = thread.user.username ?? thread.user.name;
    const avatarTone = AVATAR_TONES[thread.user.id % AVATAR_TONES.length];

    return (
        <li>
            <Link
                href={`/threads/${thread.slug}`}
                className={cn(
                    'group flex items-center justify-between gap-4 py-5 transition-colors hover:bg-muted/50 sm:-mx-3 sm:rounded-lg sm:px-3',
                    thread.is_pinned && 'bg-muted/25',
                )}
            >
                <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                    <span
                        aria-hidden
                        className={cn(
                            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1 ring-inset ring-black/5 dark:ring-white/10 sm:mt-0',
                            avatarTone,
                        )}
                    >
                        {initials}
                    </span>

                    <div className="min-w-0 flex-1">
                        <h2 className="line-clamp-2 text-[15px] leading-snug font-medium text-foreground group-hover:underline underline-offset-4">
                            {thread.title}
                        </h2>

                        <div className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            {thread.is_pinned && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground/80">
                                    <Pin className="size-3" aria-hidden />
                                    Disematkan
                                </span>
                            )}
                            {thread.is_locked && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium">
                                    <Lock className="size-3" aria-hidden />
                                    Dikunci
                                </span>
                            )}

                            <span aria-hidden>·</span>
                            <span className="truncate font-medium text-foreground/75">{author}</span>

                            {activity && (
                                <>
                                    <span aria-hidden>·</span>
                                    <time
                                        dateTime={thread.last_activity_at ?? undefined}
                                        title={fullDate(thread.last_activity_at)}
                                    >
                                        {activity}
                                    </time>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="shrink-0 pl-2">
                    <span
                        className={cn(
                            'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium tabular-nums',
                            thread.comments_count === 0
                                ? 'text-muted-foreground/50'
                                : 'bg-muted/60 text-muted-foreground',
                        )}
                    >
                        <MessageSquare className="size-3.5" aria-hidden />
                        <span>{thread.comments_count}</span>
                    </span>
                </div>
            </Link>
        </li>
    );
}

export default function Index({ threads, categories, activeCategory }: Props) {
    const { auth } = usePage<SharedProps>().props;
    const getInitials = useInitials();
    const { appearance, updateAppearance } = useAppearance();
    const isDark =
        appearance === 'dark' ||
        (appearance === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    const active = categories.find((category) => category.slug === activeCategory) ?? null;

    return (
        <>
            <Head title={active ? `${categoryDisplayName(active.name)} — Rembug` : 'Rembug — ruang diskusi'} />

            <div className="bg-background text-foreground flex min-h-screen flex-col">
                <header className="border-border bg-background sticky top-0 z-20 border-b">
                    <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
                        <Link href="/" className="flex items-baseline gap-2.5">
                            <span className="text-[17px] font-semibold tracking-tight">Rembug</span>
                        </Link>

                        <div className="ml-auto flex items-center gap-1.5">
                            <button
                                onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                                aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                                className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 place-items-center rounded-md transition-colors"
                            >
                                {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                            </button>
                            {auth?.user ? (
                                <>
                                    <Link
                                        href="/dashboard"
                                        className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-3 py-2 text-sm transition-colors"
                                    >
                                        {getInitials(auth.user.name)}
                                    </Link>
                                    <Button asChild size="sm">
                                        <Link href="/threads/create">Buat diskusi</Link>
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

                <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 overflow-x-hidden">
                    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pt-10 pb-6">
                        <div>
                            <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
                                {active ? categoryDisplayName(active.name) : 'Semua diskusi'}
                            </h1>
                            <p className="text-muted-foreground mt-1.5 text-sm">
                                {threads.total} diskusi{active ? ' di kategori ini' : ` di ${categories.length} kategori`}
                            </p>
                        </div>
                    </div>

                    <CategoryNav
                        categories={categories}
                        activeCategory={activeCategory}
                        total={threads.total}
                        variant="chips"
                    />

                    <div className="grid grid-cols-1 gap-x-12 gap-y-10 pb-20 lg:grid-cols-[minmax(0,1fr)_15rem]">
                        <section aria-label="Daftar diskusi">
                            {threads.data.length === 0 ? (
                                <div className="border-border border-t rounded-xl p-12 sm:p-16 text-center">
                                    <p className="text-sm font-medium text-muted-foreground">
                                        {active ? `Belum ada diskusi di ${active.name}.` : 'Belum ada diskusi.'}
                                    </p>
                                    <p className="text-muted-foreground mx-auto mt-2 max-w-sm text-sm">
                                        Jadilah yang pertama membuka topik, atau lihat diskusi yang sudah berjalan.
                                    </p>
                                    {active && (
                                        <Link
                                            href="/"
                                            className="decoration-border hover:decoration-foreground mt-4 inline-block text-sm underline underline-offset-4"
                                        >
                                            Lihat semua diskusi
                                        </Link>
                                    )}
                                </div>
                            ) : (
                                <>
                                    <ul className="divide-y divide-border border-t border-border">
                                        {threads.data.map((thread) => (
                                            <ThreadRow key={thread.id} thread={thread} initials={getInitials(thread.user.name)} />
                                        ))}
                                    </ul>
                                </>
                            )}

                            {threads.last_page > 1 && (
                                <nav
                                    aria-label="Navigasi halaman"
                                    className="border-border mt-10 flex items-center justify-between gap-4 border-t pt-7"
                                >
                                    {threads.prev_page_url ? (
                                        <Button asChild variant="outline" size="sm">
                                            <Link href={threads.prev_page_url} preserveScroll>
                                                <ArrowLeft className="size-4" aria-hidden />
                                                Sebelumnya
                                            </Link>
                                        </Button>
                                    ) : (
                                        <Button variant="outline" size="sm" disabled>
                                            <ArrowLeft className="size-4" aria-hidden />
                                            Sebelumnya
                                        </Button>
                                    )}

                                    <span className="text-muted-foreground text-xs tabular-nums">
                                        Halaman {threads.current_page} dari {threads.last_page}
                                    </span>

                                    {threads.next_page_url ? (
                                        <Button asChild variant="outline" size="sm">
                                            <Link href={threads.next_page_url} preserveScroll>
                                                Berikutnya
                                                <ArrowRight className="size-4" aria-hidden />
                                            </Link>
                                        </Button>
                                    ) : (
                                        <Button variant="outline" size="sm" disabled>
                                            Berikutnya
                                            <ArrowRight className="size-4" aria-hidden />
                                        </Button>
                                    )}
                                </nav>
                            )}
                        </section>

                        <aside className="hidden lg:block">
                            <div className="sticky top-20 space-y-10 pt-2">
                                <div>
                                    <h2 className="text-muted-foreground mb-2 px-2.5 text-[11px] font-medium tracking-[0.14em] uppercase">
                                        Kategori
                                    </h2>
                                    <CategoryNav
                                        categories={categories}
                                        activeCategory={activeCategory}
                                        total={threads.total}
                                        variant="list"
                                    />
                                </div>

                            </div>
                        </aside>
                    </div>
                </main>

                <footer className="border-border border-t">
                    <div className="text-muted-foreground mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs sm:px-6">
                        <span>Rembug</span>
                        <Link href="/" className="hover:text-foreground underline-offset-4 hover:underline">
                            Kembali ke atas
                        </Link>
                    </div>
                </footer>
            </div>
        </>
    );
}
