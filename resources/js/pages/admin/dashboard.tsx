import AdminLayout from '@/layouts/admin-layout';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Lock, Pin } from 'lucide-react';
import { useState } from 'react';

type ActivityPoint = {
    date: string;
    label: string;
    fullLabel: string;
    threads: number;
    comments: number;
};

type DashboardProps = {
    stats: {
        users: number;
        users_7d: number;
        admins: number;
        banned_users: number;
        threads: number;
        threads_7d: number;
        pinned_threads: number;
        locked_threads: number;
        comments: number;
        comments_7d: number;
        tags: number;
        reports: number;
        thread_reports: number;
        comment_reports: number;
    };
    activitySeries: ActivityPoint[];
    topTags: {
        id: string;
        name: string;
        slug: string;
        threads_count: number;
    }[];
    recentThreads: {
        id: string;
        title: string;
        slug: string;
        is_pinned: boolean;
        is_locked: boolean;
        comments_count: number;
        created_at: string;
        user: { id: string; name: string; username: string; avatar?: string | null } | null;
    }[];
    recentReports: {
        id: string;
        type: 'comment' | 'thread';
        reason: string | null;
        created_at: string | null;
        user: { id: string; name: string; username: string } | null;
        summary: string;
        thread: { title: string; slug: string } | null;
    }[];
    recentLogs: {
        id: string;
        action: string;
        description: string;
        created_at: string | null;
        admin: { name: string; username: string } | null;
    }[];
};

function stripHtml(html: string) {
    return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function relativeTime(iso: string | null) {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    const min = 60_000;
    const hr = 60 * min;
    const day = 24 * hr;
    if (diff < min) return 'baru saja';
    if (diff < hr) return `${Math.floor(diff / min)} mnt lalu`;
    if (diff < day) return `${Math.floor(diff / hr)} jam lalu`;
    if (diff < 7 * day) return `${Math.floor(diff / day)} hr lalu`;
    return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export default function AdminDashboard({
    stats,
    activitySeries,
    topTags,
    recentThreads,
    recentReports,
    recentLogs,
}: DashboardProps) {
    const { auth } = usePage<SharedData>().props;
    const isSuperAdmin = auth.user.role === 'superadmin';
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    const maxActivity = Math.max(
        1,
        ...activitySeries.map((d) => Math.max(d.threads, d.comments)),
    );
    const activePoint = hoveredIndex !== null ? activitySeries[hoveredIndex] : null;
    const avgCommentsPerThread = stats.threads > 0 ? (stats.comments / stats.threads).toFixed(1) : '0.0';
    const maxTagCount = Math.max(1, ...topTags.map((t) => t.threads_count));

    return (
        <AdminLayout title="Ringkasan">
            {/* Editorial Header */}
            <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                        {isSuperAdmin ? 'Superadmin · Ikhtisar Sistem' : 'Admin · Ikhtisar Moderasi'}
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[26px]">Ringkasan</h1>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                    {stats.reports > 0 ? (
                        <Link
                            href="/admin/reports"
                            className="border-destructive/30 bg-destructive/5 text-destructive hover:bg-destructive/10 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-medium transition-colors"
                        >
                            <span className="bg-destructive size-1.5 rounded-full" />
                            <span>{stats.reports} laporan perlu ditinjau</span>
                            <ArrowUpRight className="size-3.5" />
                        </Link>
                    ) : (
                        <span className="border-border bg-muted/40 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-medium">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Antrean laporan bersih
                        </span>
                    )}
                </div>
            </div>

            {/* Connected Hairline KPI Strip */}
            <section
                aria-label="Metrik utama"
                className="border-border bg-card grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-xl border lg:grid-cols-4 lg:divide-y-0"
            >
                <Link href="/admin/reports" className="group hover:bg-muted/30 flex flex-col justify-between p-4 transition-colors sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground text-xs font-medium">Laporan Menunggu</span>
                        <ArrowUpRight className="text-muted-foreground/50 group-hover:text-foreground size-3.5 transition-colors" />
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{stats.reports}</span>
                        {stats.reports > 0 && <span className="text-destructive text-xs font-medium">aktif</span>}
                    </div>
                    <p className="text-muted-foreground mt-2 text-xs tabular-nums">
                        {stats.thread_reports} utas · {stats.comment_reports} komentar
                    </p>
                </Link>

                <Link href="/admin/users" className="group hover:bg-muted/30 flex flex-col justify-between p-4 transition-colors sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground text-xs font-medium">Pengguna</span>
                        <ArrowUpRight className="text-muted-foreground/50 group-hover:text-foreground size-3.5 transition-colors" />
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{stats.users}</span>
                        {stats.users_7d > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-400 text-xs font-medium tabular-nums">
                                +{stats.users_7d} minggu ini
                            </span>
                        )}
                    </div>
                    <p className="text-muted-foreground mt-2 text-xs tabular-nums">
                        {stats.admins} staf{stats.banned_users > 0 ? ` · ${stats.banned_users} dibekukan` : ''}
                    </p>
                </Link>

                <Link href="/admin/threads" className="group hover:bg-muted/30 flex flex-col justify-between p-4 transition-colors sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground text-xs font-medium">Utas</span>
                        <ArrowUpRight className="text-muted-foreground/50 group-hover:text-foreground size-3.5 transition-colors" />
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{stats.threads}</span>
                        {stats.threads_7d > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-400 text-xs font-medium tabular-nums">
                                +{stats.threads_7d} minggu ini
                            </span>
                        )}
                    </div>
                    <p className="text-muted-foreground mt-2 text-xs tabular-nums">
                        {stats.pinned_threads} disematkan · {stats.locked_threads} dikunci
                    </p>
                </Link>

                <Link href="/admin/comments" className="group hover:bg-muted/30 flex flex-col justify-between p-4 transition-colors sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground text-xs font-medium">Komentar</span>
                        <ArrowUpRight className="text-muted-foreground/50 group-hover:text-foreground size-3.5 transition-colors" />
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{stats.comments}</span>
                        {stats.comments_7d > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-400 text-xs font-medium tabular-nums">
                                +{stats.comments_7d} minggu ini
                            </span>
                        )}
                    </div>
                    <p className="text-muted-foreground mt-2 text-xs tabular-nums">
                        Rata-rata {avgCommentsPerThread} / utas
                    </p>
                </Link>
            </section>

            {/* Asymmetric Main Grid: 8 cols primary + 4 cols secondary */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left Column */}
                <div className="space-y-6 lg:col-span-8">
                    {/* 7-Day Activity Chart */}
                    <section className="border-border bg-card rounded-xl border p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <h2 className="text-sm font-semibold tracking-tight">Aktivitas 7 Hari Terakhir</h2>
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    {activePoint ? (
                                        <span className="text-foreground font-medium tabular-nums">
                                            {activePoint.fullLabel} — {activePoint.threads} utas, {activePoint.comments} komentar
                                        </span>
                                    ) : (
                                        <span className="tabular-nums">
                                            Total {stats.threads_7d} utas & {stats.comments_7d} komentar baru
                                        </span>
                                    )}
                                </p>
                            </div>

                            <div className="flex items-center gap-4 text-xs">
                                <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                    <span className="bg-foreground inline-block size-2 rounded-[2px]" />
                                    Utas
                                </span>
                                <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                    <span className="bg-muted-foreground/35 inline-block size-2 rounded-[2px]" />
                                    Komentar
                                </span>
                            </div>
                        </div>

                        <div className="mt-6">
                            <div className="relative h-44">
                                {/* Subtle horizontal guide lines */}
                                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6">
                                    <div className="border-border/60 border-t border-dashed" />
                                    <div className="border-border/60 border-t border-dashed" />
                                    <div className="border-border border-t" />
                                </div>

                                <div className="relative z-10 grid h-full grid-cols-7 items-end gap-2 sm:gap-3">
                                    {activitySeries.map((point, idx) => {
                                        const threadPct = point.threads > 0 ? Math.max(8, (point.threads / maxActivity) * 100) : 0;
                                        const commentPct = point.comments > 0 ? Math.max(8, (point.comments / maxActivity) * 100) : 0;
                                        const isHovered = hoveredIndex === idx;

                                        return (
                                            <button
                                                key={point.date}
                                                type="button"
                                                onMouseEnter={() => setHoveredIndex(idx)}
                                                onMouseLeave={() => setHoveredIndex(null)}
                                                onFocus={() => setHoveredIndex(idx)}
                                                onBlur={() => setHoveredIndex(null)}
                                                className="group flex h-full flex-col items-center justify-end gap-2 focus:outline-none"
                                                aria-label={`${point.fullLabel}: ${point.threads} utas, ${point.comments} komentar`}
                                            >
                                                <div className="flex h-36 w-full items-end justify-center gap-1 sm:gap-1.5">
                                                    <div
                                                        className={`w-2.5 rounded-t-sm transition-all sm:w-3.5 ${
                                                            point.threads === 0
                                                                ? 'bg-muted h-1'
                                                                : isHovered
                                                                  ? 'bg-foreground'
                                                                  : 'bg-foreground/85'
                                                        }`}
                                                        style={point.threads > 0 ? { height: `${threadPct}%` } : undefined}
                                                    />
                                                    <div
                                                        className={`w-2.5 rounded-t-sm transition-all sm:w-3.5 ${
                                                            point.comments === 0
                                                                ? 'bg-muted h-1'
                                                                : isHovered
                                                                  ? 'bg-muted-foreground/60'
                                                                  : 'bg-muted-foreground/35'
                                                        }`}
                                                        style={point.comments > 0 ? { height: `${commentPct}%` } : undefined}
                                                    />
                                                </div>
                                                <span
                                                    className={`text-[11px] tabular-nums transition-colors ${
                                                        isHovered ? 'text-foreground font-medium' : 'text-muted-foreground'
                                                    }`}
                                                >
                                                    {point.label}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Recent Reports Queue */}
                    <section className="border-border bg-card overflow-hidden rounded-xl border">
                        <div className="border-border flex items-center justify-between border-b px-5 py-3.5">
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm font-semibold tracking-tight">Antrean Laporan</h2>
                                {stats.reports > 0 && (
                                    <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums">
                                        {stats.reports}
                                    </span>
                                )}
                            </div>
                            <Link href="/admin/reports" className="text-muted-foreground hover:text-foreground text-xs font-medium transition-colors">
                                Kelola semua →
                            </Link>
                        </div>

                        {recentReports.length === 0 ? (
                            <div className="px-5 py-10 text-center">
                                <p className="text-muted-foreground text-sm">Tidak ada laporan yang menunggu peninjauan.</p>
                            </div>
                        ) : (
                            <div className="divide-border divide-y">
                                {recentReports.map((report) => (
                                    <Link
                                        key={report.id}
                                        href="/admin/reports"
                                        className="hover:bg-muted/35 flex items-start justify-between gap-4 px-5 py-3.5 transition-colors"
                                    >
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="border-border text-muted-foreground shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase">
                                                    {report.type === 'thread' ? 'Utas' : 'Komentar'}
                                                </span>
                                                <p className="truncate text-sm font-medium">{stripHtml(report.summary)}</p>
                                            </div>
                                            <p className="text-muted-foreground truncate text-xs">
                                                oleh <span className="text-foreground/80">@{report.user?.username ?? '-'}</span>
                                                {report.reason ? ` · "${report.reason}"` : ''}
                                            </p>
                                        </div>
                                        <span className="text-muted-foreground shrink-0 text-[11px] tabular-nums">
                                            {relativeTime(report.created_at)}
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* Right Column */}
                <div className="space-y-6 lg:col-span-4">
                    {/* Recent Threads */}
                    <section className="border-border bg-card overflow-hidden rounded-xl border">
                        <div className="border-border flex items-center justify-between border-b px-5 py-3.5">
                            <h2 className="text-sm font-semibold tracking-tight">Utas Terbaru</h2>
                            <Link href="/admin/threads" className="text-muted-foreground hover:text-foreground text-xs font-medium transition-colors">
                                Semua →
                            </Link>
                        </div>

                        {recentThreads.length === 0 ? (
                            <p className="text-muted-foreground px-5 py-8 text-center text-sm">Belum ada utas.</p>
                        ) : (
                            <div className="divide-border divide-y">
                                {recentThreads.map((thread) => (
                                    <Link
                                        key={thread.id}
                                        href={`/threads/${thread.slug}`}
                                        className="hover:bg-muted/35 block px-5 py-3 transition-colors"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="line-clamp-1 text-sm font-medium">{thread.title}</p>
                                            {(thread.is_pinned || thread.is_locked) && (
                                                <span className="text-muted-foreground mt-0.5 flex shrink-0 items-center gap-1">
                                                    {thread.is_pinned && <Pin className="size-3" />}
                                                    {thread.is_locked && <Lock className="size-3" />}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-muted-foreground mt-1 flex items-center justify-between gap-2 text-xs">
                                            <span className="truncate">@{thread.user?.username ?? '-'}</span>
                                            <span className="shrink-0 tabular-nums">
                                                {thread.comments_count} balasan · {relativeTime(thread.created_at)}
                                            </span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Top Tags with proportional bars */}
                    <section className="border-border bg-card overflow-hidden rounded-xl border">
                        <div className="border-border flex items-center justify-between border-b px-5 py-3.5">
                            <h2 className="text-sm font-semibold tracking-tight">Tag Teraktif</h2>
                            <Link href="/admin/tags" className="text-muted-foreground hover:text-foreground text-xs font-medium transition-colors">
                                {stats.tags} tag →
                            </Link>
                        </div>

                        {topTags.length === 0 ? (
                            <p className="text-muted-foreground px-5 py-8 text-center text-sm">Belum ada tag.</p>
                        ) : (
                            <div className="space-y-3 p-5">
                                {topTags.map((tag) => {
                                    const widthPct = Math.max(6, (tag.threads_count / maxTagCount) * 100);
                                    return (
                                        <div key={tag.id} className="space-y-1.5">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="truncate font-medium">#{tag.name}</span>
                                                <span className="text-muted-foreground shrink-0 tabular-nums">{tag.threads_count} utas</span>
                                            </div>
                                            <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                                <div
                                                    className="bg-foreground/75 h-full rounded-full transition-all"
                                                    style={{ width: `${widthPct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* Superadmin-only Recent Moderation Log */}
                    {isSuperAdmin && (
                        <section className="border-border bg-card overflow-hidden rounded-xl border">
                            <div className="border-border flex items-center justify-between border-b px-5 py-3.5">
                                <h2 className="text-sm font-semibold tracking-tight">Aktivitas Staf</h2>
                                <Link
                                    href="/admin/activity-logs"
                                    className="text-muted-foreground hover:text-foreground text-xs font-medium transition-colors"
                                >
                                    Log →
                                </Link>
                            </div>

                            {recentLogs.length === 0 ? (
                                <p className="text-muted-foreground px-5 py-8 text-center text-sm">Belum ada log moderasi.</p>
                            ) : (
                                <div className="divide-border divide-y">
                                    {recentLogs.map((log) => (
                                        <div key={log.id} className="px-5 py-3">
                                            <p className="line-clamp-2 text-xs leading-relaxed">{log.description}</p>
                                            <p className="text-muted-foreground mt-1 text-[11px] tabular-nums">
                                                @{log.admin?.username ?? 'sistem'} · {relativeTime(log.created_at)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
