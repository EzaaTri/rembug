import { Pagination } from '@/components/threads/Pagination';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import AdminLayout from '@/layouts/admin-layout';
import { Link, router } from '@inertiajs/react';
import { ExternalLink, Search, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

type CommentItem = {
    id: string;
    body: string;
    created_at: string;
    user: { id: string; name: string; username: string } | null;
    thread: { id: string; title: string; slug: string } | null;
};

type CommentsProps = {
    comments: {
        data: CommentItem[];
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filters: {
        search: string;
    };
};

function stripHtml(html: string) {
    return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function AdminComments({ comments, filters }: CommentsProps) {
    const [search, setSearch] = useState(filters.search);
    const [targetDelete, setTargetDelete] = useState<CommentItem | null>(null);

    const handleSearch: FormEventHandler = (e) => {
        e.preventDefault();
        router.get(route('admin.comments.index'), search ? { search } : {}, { preserveState: true, replace: true });
    };

    const confirmDelete = () => {
        if (!targetDelete) return;
        router.delete(route('admin.comments.destroy', targetDelete.id), {
            preserveScroll: true,
            onFinish: () => setTargetDelete(null),
        });
    };

    return (
        <AdminLayout title="Kelola Komentar">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Kelola Komentar</h1>
                    <p className="text-muted-foreground text-sm">Cari dan moderasi komentar pengguna di Rembug.</p>
                </div>

                <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-80">
                    <div className="relative flex-1">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari isi komentar, penulis, utas..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Cari
                    </Button>
                </form>
            </div>

            {comments.data.length === 0 ? (
                <div className="border-border bg-card rounded-2xl border p-10 text-center">
                    <p className="text-muted-foreground text-sm">Tidak ada komentar ditemukan.</p>
                </div>
            ) : (
                <div className="border-border bg-card divide-border divide-y rounded-2xl border">
                    {comments.data.map((comment) => (
                        <div key={comment.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <p className="break-words text-sm whitespace-pre-wrap">{stripHtml(comment.body)}</p>
                                <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                    <span>@{comment.user?.username ?? '-'}</span>
                                    <span>·</span>
                                    <span>
                                        {new Date(comment.created_at).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </span>
                                    {comment.thread && (
                                        <>
                                            <span>·</span>
                                            <Link
                                                href={`/threads/${comment.thread.slug}`}
                                                className="hover:text-foreground inline-flex items-center gap-1 underline underline-offset-2"
                                            >
                                                <span className="line-clamp-1">{comment.thread.title}</span>
                                                <ExternalLink className="size-3 shrink-0" />
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setTargetDelete(comment)}
                                className="text-destructive border-border hover:bg-destructive/10 hover:text-destructive w-fit shrink-0"
                            >
                                <Trash2 className="mr-1.5 size-3.5" />
                                Hapus
                            </Button>
                        </div>
                    ))}
                </div>
            )}

            <Pagination
                currentPage={comments.current_page}
                lastPage={comments.last_page}
                prevPageUrl={comments.prev_page_url}
                nextPageUrl={comments.next_page_url}
            />

            <ConfirmDialog
                open={targetDelete !== null}
                onOpenChange={(open) => !open && setTargetDelete(null)}
                title="Hapus komentar ini?"
                description="Komentar ini akan dihapus secara permanen dari utas."
                confirmText="Hapus Komentar"
                variant="destructive"
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
