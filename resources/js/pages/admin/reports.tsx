import { Pagination } from '@/components/threads/Pagination';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import AdminLayout from '@/layouts/admin-layout';
import { Link, router } from '@inertiajs/react';
import { Check, ExternalLink, Trash2 } from 'lucide-react';
import { useState } from 'react';

type ReportItem = {
    id: string;
    reason: string | null;
    created_at: string;
    user: { id: string; name: string; username: string } | null;
    comment: {
        id: string;
        body: string;
        created_at: string;
        user: { id: string; name: string; username: string } | null;
        thread: { id: string; title: string; slug: string } | null;
    } | null;
};

type ThreadReportItem = {
    id: string;
    reason: string | null;
    created_at: string;
    user: { id: string; name: string; username: string } | null;
    thread: { id: string; title: string; slug: string; body: string; user: { name: string; username: string } | null } | null;
};

type Paginated<T> = {
    data: T[];
    total: number;
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type ReportsProps = {
    reports: Paginated<ReportItem>;
    threadReports: Paginated<ThreadReportItem>;
};

function stripHtml(html: string) {
    return html
        .replace(/<[^>]*>/g, ' ')
        .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
        .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&nbsp;/gi, ' ')
        .replace(/&quot;/gi, '"')
        .replace(/&apos;/gi, "'")
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&amp;/gi, '&')
        .replace(/\s+/g, ' ')
        .trim();
}

export default function AdminReports({ reports, threadReports }: ReportsProps) {
    const [targetDelete, setTargetDelete] = useState<ReportItem | null>(null);
    const [targetThreadDelete, setTargetThreadDelete] = useState<ThreadReportItem | null>(null);

    const dismissReport = (reportId: string) => {
        router.delete(route('admin.reports.dismiss', reportId), { preserveScroll: true });
    };

    const deleteReportedComment = () => {
        if (!targetDelete) return;
        router.delete(route('admin.reports.delete-comment', targetDelete.id), {
            preserveScroll: true,
            onFinish: () => setTargetDelete(null),
        });
    };

    const dismissThreadReport = (reportId: string) => {
        router.delete(route('admin.thread-reports.dismiss', reportId), { preserveScroll: true });
    };

    const deleteReportedThread = () => {
        if (!targetThreadDelete) return;
        router.delete(route('admin.thread-reports.delete-thread', targetThreadDelete.id), {
            preserveScroll: true,
            onFinish: () => setTargetThreadDelete(null),
        });
    };

    return (
        <AdminLayout title="Laporan Komunitas">
            <div className="space-y-10">
                {/* Thread Reports */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2.5">
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">
                                Laporan Utas{' '}
                                <span className="text-muted-foreground text-sm font-normal">({threadReports.total})</span>
                            </h2>
                            <p className="text-muted-foreground text-sm">Tinjau utas yang dilaporkan pengguna.</p>
                        </div>
                    </div>

                    {threadReports.data.length === 0 ? (
                        <div className="border-border bg-card rounded-2xl border p-10 text-center">
                            <p className="text-muted-foreground text-sm">Tidak ada laporan utas saat ini.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {threadReports.data.map((report) => (
                                <div key={report.id} className="border-border bg-card space-y-3 rounded-2xl border p-4 sm:p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="space-y-0.5 text-xs">
                                            <p className="text-muted-foreground">
                                                Dilaporkan oleh <span className="text-foreground font-medium">@{report.user?.username ?? '-'}</span>
                                                {report.reason && (
                                                    <>
                                                        {' '}
                                                        · Alasan: <span className="text-foreground font-medium">{report.reason}</span>
                                                    </>
                                                )}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <Button type="button" variant="outline" size="sm" onClick={() => dismissThreadReport(report.id)}>
                                                <Check className="mr-1.5 size-3.5" />
                                                Abaikan
                                            </Button>
                                            {report.thread && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setTargetThreadDelete(report)}
                                                    className="text-destructive border-border hover:bg-destructive/10 hover:text-destructive"
                                                >
                                                    <Trash2 className="mr-1.5 size-3.5" />
                                                    Hapus Utas
                                                </Button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="bg-muted/50 rounded-xl p-3.5 sm:p-4">
                                        {report.thread ? (
                                            <Link href={`/threads/${report.thread.slug}`} className="group inline-flex items-center gap-1.5 font-medium hover:underline">
                                                {report.thread.title}
                                                <ExternalLink className="text-muted-foreground size-3 shrink-0" />
                                            </Link>
                                        ) : (
                                            <span className="text-muted-foreground italic">Utas sudah dihapus</span>
                                        )}
                                        <p className="text-muted-foreground mt-1 text-xs">
                                            Penulis: @{report.thread?.user?.username ?? '-'}
                                        </p>
                                        <p className="text-muted-foreground mt-2.5 line-clamp-3 text-sm italic">
                                            "{report.thread ? stripHtml(report.thread.body) : 'Utas sudah tidak tersedia.'}"
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <Pagination
                        currentPage={threadReports.current_page}
                        lastPage={threadReports.last_page}
                        prevPageUrl={threadReports.prev_page_url}
                        nextPageUrl={threadReports.next_page_url}
                    />
                </section>

                {/* Comment Reports */}
                <section className="space-y-4">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight">
                            Laporan Komentar{' '}
                            <span className="text-muted-foreground text-sm font-normal">({reports.total})</span>
                        </h2>
                        <p className="text-muted-foreground text-sm">Tinjau komentar yang dilaporkan pengguna.</p>
                    </div>

                    {reports.data.length === 0 ? (
                        <div className="border-border bg-card rounded-2xl border p-10 text-center">
                            <p className="text-muted-foreground text-sm">Tidak ada laporan komentar saat ini.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {reports.data.map((report) => (
                                <div key={report.id} className="border-border bg-card space-y-3 rounded-2xl border p-4 sm:p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="space-y-0.5 text-xs">
                                            <p className="text-muted-foreground">
                                                Dilaporkan oleh <span className="text-foreground font-medium">@{report.user?.username ?? '-'}</span>
                                                {report.reason && (
                                                    <>
                                                        {' '}
                                                        · Alasan: <span className="text-foreground font-medium">{report.reason}</span>
                                                    </>
                                                )}
                                            </p>
                                            {report.comment?.thread && (
                                                <Link
                                                    href={`/threads/${report.comment.thread.slug}`}
                                                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 underline underline-offset-2"
                                                >
                                                    Utas: {report.comment.thread.title}
                                                    <ExternalLink className="size-3" />
                                                </Link>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <Button type="button" variant="outline" size="sm" onClick={() => dismissReport(report.id)}>
                                                <Check className="mr-1.5 size-3.5" />
                                                Abaikan
                                            </Button>
                                            {report.comment && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setTargetDelete(report)}
                                                    className="text-destructive border-border hover:bg-destructive/10 hover:text-destructive"
                                                >
                                                    <Trash2 className="mr-1.5 size-3.5" />
                                                    Hapus Komentar
                                                </Button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="bg-muted/50 rounded-xl p-3.5 text-sm">
                                        <p className="text-muted-foreground mb-1 text-xs">
                                            Komentar dari @{report.comment?.user?.username ?? '-'}
                                        </p>
                                        <p className="break-words whitespace-pre-wrap">
                                            {report.comment ? stripHtml(report.comment.body) : 'Komentar sudah tidak tersedia.'}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <Pagination
                        currentPage={reports.current_page}
                        lastPage={reports.last_page}
                        prevPageUrl={reports.prev_page_url}
                        nextPageUrl={reports.next_page_url}
                    />
                </section>
            </div>

            <ConfirmDialog
                open={targetDelete !== null}
                onOpenChange={(open) => !open && setTargetDelete(null)}
                title="Hapus komentar yang dilaporkan?"
                description="Komentar beserta laporan terkait akan dihapus secara permanen."
                confirmText="Hapus Komentar"
                variant="destructive"
                onConfirm={deleteReportedComment}
            />

            <ConfirmDialog
                open={targetThreadDelete !== null}
                onOpenChange={(open) => !open && setTargetThreadDelete(null)}
                title="Hapus utas yang dilaporkan?"
                description="Utas beserta semua komentar dan laporan terkait akan dihapus secara permanen."
                confirmText="Hapus Utas"
                variant="destructive"
                onConfirm={deleteReportedThread}
            />
        </AdminLayout>
    );
}
