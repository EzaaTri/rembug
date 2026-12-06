import { Pagination } from '@/components/threads/Pagination';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import AdminLayout from '@/layouts/admin-layout';
import { Link, router } from '@inertiajs/react';
import { ExternalLink, Lock, LockOpen, Pin, PinOff, Search, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

type ThreadItem = {
    id: string;
    title: string;
    slug: string;
    is_pinned: boolean;
    is_locked: boolean;
    comments_count: number;
    created_at: string;
    user: { id: string; name: string; username: string } | null;
    tags: { id: string; name: string; slug: string }[];
};

type ThreadsProps = {
    threads: {
        data: ThreadItem[];
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filters: {
        search: string;
    };
};

export default function AdminThreads({ threads, filters }: ThreadsProps) {
    const [search, setSearch] = useState(filters.search);
    const [targetDelete, setTargetDelete] = useState<ThreadItem | null>(null);

    const handleSearch: FormEventHandler = (e) => {
        e.preventDefault();
        router.get(route('admin.threads.index'), search ? { search } : {}, { preserveState: true, replace: true });
    };

    const togglePin = (thread: ThreadItem) => {
        router.patch(route('admin.threads.pin', thread.slug), {}, { preserveScroll: true });
    };

    const toggleLock = (thread: ThreadItem) => {
        router.patch(route('admin.threads.lock', thread.slug), {}, { preserveScroll: true });
    };

    const confirmDelete = () => {
        if (!targetDelete) return;
        router.delete(route('admin.threads.destroy', targetDelete.slug), {
            preserveScroll: true,
            onFinish: () => setTargetDelete(null),
        });
    };

    return (
        <AdminLayout title="Kelola Utas">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Kelola Utas</h1>
                    <p className="text-muted-foreground text-sm">Cari, sematkan, kunci, atau hapus utas di Rembug.</p>
                </div>

                <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-80">
                    <div className="relative flex-1">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul atau penulis..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Cari
                    </Button>
                </form>
            </div>

            {threads.data.length === 0 ? (
                <div className="border-border bg-card rounded-2xl border p-10 text-center">
                    <p className="text-muted-foreground text-sm">Tidak ada utas ditemukan.</p>
                </div>
            ) : (
                <div className="border-border bg-card divide-border divide-y rounded-2xl border">
                    {threads.data.map((thread) => (
                        <div key={thread.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <Link
                                        href={`/threads/${thread.slug}`}
                                        className="inline-flex min-w-0 items-center gap-1.5 font-medium hover:underline"
                                    >
                                        <span className="line-clamp-1">{thread.title}</span>
                                        <ExternalLink className="text-muted-foreground size-3.5 shrink-0" />
                                    </Link>
                                    {thread.is_pinned && (
                                        <span className="bg-muted text-foreground inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium">
                                            <Pin className="size-3" />
                                            Disematkan
                                        </span>
                                    )}
                                    {thread.is_locked && (
                                        <span className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium">
                                            <Lock className="size-3" />
                                            Dikunci
                                        </span>
                                    )}
                                </div>
                                <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                    <span>@{thread.user?.username ?? '-'}</span>
                                    <span>·</span>
                                    <span>{thread.comments_count} komentar</span>
                                    {thread.tags.length > 0 && (
                                        <>
                                            <span>·</span>
                                            <span>{thread.tags.map((t) => `#${t.name}`).join(' ')}</span>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <Button
                                    type="button"
                                    variant={thread.is_pinned ? 'secondary' : 'outline'}
                                    size="sm"
                                    onClick={() => togglePin(thread)}
                                    title={thread.is_pinned ? 'Lepas sematan' : 'Sematkan utas'}
                                >
                                    {thread.is_pinned ? <PinOff className="mr-1.5 size-3.5" /> : <Pin className="mr-1.5 size-3.5" />}
                                    {thread.is_pinned ? 'Lepas Pin' : 'Pin'}
                                </Button>

                                <Button
                                    type="button"
                                    variant={thread.is_locked ? 'secondary' : 'outline'}
                                    size="sm"
                                    onClick={() => toggleLock(thread)}
                                    title={thread.is_locked ? 'Buka kunci' : 'Kunci utas'}
                                >
                                    {thread.is_locked ? <LockOpen className="mr-1.5 size-3.5" /> : <Lock className="mr-1.5 size-3.5" />}
                                    {thread.is_locked ? 'Buka' : 'Kunci'}
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setTargetDelete(thread)}
                                    className="text-destructive border-border hover:bg-destructive/10 hover:text-destructive"
                                >
                                    <Trash2 className="mr-1.5 size-3.5" />
                                    Hapus
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Pagination
                currentPage={threads.current_page}
                lastPage={threads.last_page}
                prevPageUrl={threads.prev_page_url}
                nextPageUrl={threads.next_page_url}
            />

            <ConfirmDialog
                open={targetDelete !== null}
                onOpenChange={(open) => !open && setTargetDelete(null)}
                title="Hapus utas ini?"
                description={targetDelete ? `Utas "${targetDelete.title}" akan dihapus secara permanen.` : ''}
                confirmText="Hapus Utas"
                variant="destructive"
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
