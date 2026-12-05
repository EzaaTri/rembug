import SimpleLayout from '@/layouts/simple-layout';
import { type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import {
    MessageSquare,
    Settings,
    FileText,
    CalendarDays,
    ChevronRight,
    MoreVertical,
    Trash2,
} from 'lucide-react';

type Thread = {
    id: number;
    title: string;
    slug: string;
    comments_count: number;
    tags?: { id: number; name: string; slug: string }[];
};

type Props = {
    threads: Thread[];
    user: {
        id: number;
        name: string;
        username: string | null;
        email: string;
        avatar?: string | null;
        bio?: string | null;
        email_verified_at?: string | null;
        created_at: string;
    };
    stats: {
        threads_count: number;
        comments_count: number;
        likes_count: number;
        bookmarks_count: number;
        total_views: number;
        member_since: string;
    };
};

export default function Profile({ threads, user, stats }: Props) {
    const { auth } = usePage<SharedData>().props;
    const currentUser = user ?? auth?.user ?? null;
    const { toast } = useToast();
    const [threadToDelete, setThreadToDelete] = useState<Thread | null>(null);

    const handleDeleteThread = () => {
        if (!threadToDelete) return;
        router.delete(`/threads/${threadToDelete.slug}`, {
            preserveScroll: true,
            onSuccess: () => {
                setThreadToDelete(null);
                toast({
                    title: 'Berhasil!',
                    description: 'Postingan berhasil dihapus.',
                    variant: 'success',
                });
            },
            onError: () => {
                toast({
                    title: 'Gagal',
                    description: 'Tidak dapat menghapus postingan.',
                    variant: 'destructive',
                });
            },
        });
    };

    if (!currentUser) {
        return (
            <SimpleLayout>
                <Head title="Profil" />
                <div className="flex h-full flex-col items-center justify-center p-4">
                    <div className="text-center">
                        <h2 className="text-lg font-medium text-foreground">
                            Memuat profil...
                        </h2>
                    </div>
                </div>
            </SimpleLayout>
        );
    }

    const initials = currentUser.name
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase();

    return (
        <SimpleLayout>
            <Head title="Profil" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6">
                {/* Cover Photo */}
                <div className="relative h-36 sm:h-44 w-full overflow-hidden rounded-2xl bg-slate-800">
                    <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(255,255,255,0.03)_10px,rgba(255,255,255,0.03)_20px)]" />
                    <div className="absolute inset-0 flex items-end justify-end p-3">
                        <Button asChild variant="secondary" size="sm" className="shadow-sm">
                            <Link href="/settings/profile" className="flex items-center gap-1.5">
                                <Settings className="size-3.5" />
                                Edit Profil
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Profile Header */}
                <div className="relative -mt-14 sm:-mt-16 flex flex-col gap-4 px-2 sm:px-4">
                    <Avatar className="size-28 sm:size-32 ring-4 ring-card shadow-lg">
                        {currentUser.avatar ? (
                            <AvatarImage src={currentUser.avatar} alt={currentUser.name} />
                        ) : (
                            <AvatarFallback className="text-xl font-semibold">
                                {initials}
                            </AvatarFallback>
                        )}
                    </Avatar>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-2xl font-bold sm:text-3xl">{currentUser.name}</h1>
                            </div>
                            <p className="mt-0.5 text-sm text-muted-foreground">
                                @{currentUser.username || currentUser.email}
                            </p>
                            {currentUser.bio && (
                                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                                    {currentUser.bio}
                                </p>
                            )}
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                    <CalendarDays className="size-3.5" />
                                    Bergabung {stats.member_since}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Postingan Saya */}
                <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
                    <div className="flex items-center justify-between border-b border-border/60 px-5 py-4 sm:px-6">
                        <h2 className="font-semibold text-lg">Postingan Terbaru Saya</h2>
                        <Link
                            href="/threads"
                            className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                            Lihat semua
                            <ChevronRight className="size-3.5" />
                        </Link>
                    </div>

                    {threads.length === 0 ? (
                        <div className="px-6 py-16 text-center">
                            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-muted/60">
                                <FileText className="size-6 text-muted-foreground" />
                            </div>
                            <p className="mt-4 text-sm font-medium text-foreground">
                                Belum ada postingan.
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Mulai buat postingan pertama Anda dan berbagi ide.
                            </p>
                            <Button asChild size="sm" className="mt-4">
                                <Link href="/threads/create">Buat Postingan</Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="divide-y divide-border/40">
                            {threads.map((thread) => (
                                <div
                                    key={thread.id}
                                    className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-muted/40 sm:px-6"
                                >
                                    <div className="min-w-0 flex-1">
                                        <Link
                                            href={`/threads/${thread.slug}`}
                                            className="line-clamp-2 font-medium transition-colors group-hover:text-primary group-hover:underline underline-offset-4"
                                        >
                                            {thread.title}
                                        </Link>
                                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                            {thread.tags && thread.tags.length > 0 && (
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    {thread.tags.slice(0, 3).map((tag) => (
                                                        <span
                                                            key={tag.id}
                                                            className="rounded-md bg-muted px-2 py-0.5 font-medium"
                                                        >
                                                            #{tag.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                            <span className="flex items-center gap-1">
                                                <MessageSquare className="size-3" />
                                                {thread.comments_count}
                                            </span>
                                        </div>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                                                aria-label={`Opsi untuk ${thread.title}`}
                                            >
                                                <MoreVertical className="size-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                                onClick={() => setThreadToDelete(thread)}
                                                className="text-destructive focus:text-destructive flex items-center gap-2 cursor-pointer"
                                            >
                                                <Trash2 className="size-4" />
                                                Hapus
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={threadToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setThreadToDelete(null);
                }}
                title="Hapus Postingan"
                description="Apakah Anda yakin ingin menghapus postingan ini? Tindakan ini tidak bisa dibatalkan."
                confirmText="Hapus"
                onConfirm={handleDeleteThread}
            />
        </SimpleLayout>
    );
}
