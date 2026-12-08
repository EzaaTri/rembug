import SimpleLayout from '@/layouts/simple-layout';
import { Head, Link, router } from '@inertiajs/react';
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
import { ImageLightbox } from '@/components/ui/image-lightbox';
import { useToast } from '@/components/ui/toast';
import { Pagination } from '@/components/threads/Pagination';
import { profileUrl } from '@/lib/profile-url';
import { cn } from '@/lib/utils';
import {
    MessageSquare,
    Settings,
    FileText,
    CalendarDays,
    MoreVertical,
    Trash2,
    Pencil,
    Heart,
    Bookmark,
    Share2,
    AtSign,
    Link2,
} from 'lucide-react';

type Tab = 'posts' | 'comments' | 'likes' | 'bookmarks';

type Thread = {
    id: string;
    title: string;
    slug: string;
    comments_count: number;
    tags?: { id: string; name: string; slug: string }[];
    user?: { id: string; name: string; username: string; avatar?: string | null };
};

type ProfileComment = {
    id: string;
    body: string;
    created_at: string;
    thread: { id: string; title: string; slug: string } | null;
};

type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type Props = {
    user: {
        id: string;
        name: string;
        username: string;
        avatar?: string | null;
        banner?: string | null;
        bio?: string | null;
        created_at: string;
    };
    is_owner: boolean;
    tab: Tab;
    counts: {
        posts: number;
        comments: number;
        likes: number;
        bookmarks: number | null;
    };
    member_since: string;
    threads: Paginated<Thread> | null;
    comments: Paginated<ProfileComment> | null;
};

const EMPTY_TEXT: Record<Tab, { owner: string; visitor: string }> = {
    posts: { owner: 'Anda belum membuat utas.', visitor: 'Belum ada utas.' },
    comments: { owner: 'Anda belum menulis komentar.', visitor: 'Belum ada komentar.' },
    likes: { owner: 'Anda belum menyukai utas apa pun.', visitor: 'Belum ada utas yang disukai.' },
    bookmarks: { owner: 'Belum ada utas yang disimpan.', visitor: '' },
};

function relativeTime(value: string) {
    const diff = (Date.now() - new Date(value).getTime()) / 1000;
    const rtf = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });
    if (diff < 60) return 'baru saja';
    if (diff < 3600) return rtf.format(-Math.floor(diff / 60), 'minute');
    if (diff < 86400) return rtf.format(-Math.floor(diff / 3600), 'hour');
    if (diff < 2592000) return rtf.format(-Math.floor(diff / 86400), 'day');
    return new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function stripHtml(html: string) {
    return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function Profile({ user, is_owner, tab, counts, member_since, threads, comments }: Props) {
    const { toast } = useToast();
    const [threadToDelete, setThreadToDelete] = useState<Thread | null>(null);
    const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

    const baseUrl = is_owner ? '/profile' : profileUrl(user);

    const tabs: { key: Tab; label: string; icon: typeof FileText; count: number | null }[] = [
        { key: 'posts', label: 'Utas', icon: FileText, count: counts.posts },
        { key: 'comments', label: 'Komentar', icon: MessageSquare, count: counts.comments },
        ...(is_owner
            ? [
                  { key: 'likes' as Tab, label: 'Disukai', icon: Heart, count: counts.likes },
                  { key: 'bookmarks' as Tab, label: 'Disimpan', icon: Bookmark, count: counts.bookmarks },
              ]
            : []),
    ];

    const handleDeleteThread = () => {
        if (!threadToDelete) return;
        router.delete(`/threads/${threadToDelete.slug}`, {
            preserveScroll: true,
            onSuccess: () => {
                setThreadToDelete(null);
                toast({
                    title: 'Berhasil!',
                    description: 'Utas berhasil dihapus.',
                    variant: 'success',
                });
            },
            onError: () => {
                toast({
                    title: 'Gagal',
                    description: 'Tidak dapat menghapus utas.',
                    variant: 'destructive',
                });
            },
        });
    };

    const initials = (user.name || user.username || 'U')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((n: string) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    const pageData = tab === 'comments' ? comments : threads;
    const isEmpty = !pageData || pageData.data.length === 0;

    return (
        <SimpleLayout>
            <Head title={is_owner ? 'Profil' : user.name} />

            <div className="flex h-full flex-1 flex-col gap-5 sm:gap-6">
                {/* Cover */}
                <div className="bg-muted relative h-32 w-full overflow-hidden rounded-2xl sm:h-52">
                    {user.banner && (
                        <img
                            src={user.banner}
                            alt={`Banner profil ${user.name}`}
                            decoding="async"
                            className="h-full w-full object-cover"
                        />
                    )}
                </div>

                {/* Header */}
                <div className="relative -mt-12 flex flex-col gap-4 px-1 sm:-mt-16 sm:px-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <Avatar
                            className={cn(
                                'size-22 ring-4 ring-card shadow-lg sm:size-32',
                                user.avatar && 'cursor-pointer transition-opacity hover:opacity-90',
                            )}
                            onClick={() => user.avatar && setLightbox({ src: user.avatar, alt: 'Foto profil ' + user.name })}
                        >
                            {user.avatar && (
                                <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />
                            )}
                            <AvatarFallback className="bg-muted text-foreground text-2xl font-semibold sm:text-3xl">
                                {initials}
                            </AvatarFallback>
                        </Avatar>

                        {lightbox && (
                            <ImageLightbox
                                src={lightbox.src}
                                alt={lightbox.alt}
                                open={true}
                                onClose={() => setLightbox(null)}
                            />
                        )}

                        <div className="flex items-center gap-2 pb-1">
                            {is_owner ? (
                                <Button asChild variant="secondary" size="sm" className="shadow-sm">
                                    <Link href="/settings/profile" className="flex items-center gap-1.5">
                                        <Settings className="size-3.5" />
                                        Edit Profil
                                    </Link>
                                </Button>
                            ) : (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    className="shadow-sm"
                                    onClick={() => {
                                        navigator.clipboard.writeText(window.location.href);
                                        toast({
                                            title: 'Tautan disalin',
                                            description: 'Tautan profil sudah disalin ke papan klip.',
                                            variant: 'success',
                                        });
                                    }}
                                >
                                    <Share2 className="size-3.5" />
                                    Bagikan
                                </Button>
                            )}
                        </div>
                    </div>

                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold sm:text-3xl">{user.name}</h1>
                        <p className="text-muted-foreground mt-0.5 flex items-center gap-1 text-sm">
                            <AtSign className="size-3.5" />
                            {user.username}
                        </p>
                        {user.bio ? (
                            <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-relaxed">{user.bio}</p>
                        ) : (
                            is_owner && (
                                <Link
                                    href="/settings/profile"
                                    className="text-muted-foreground hover:text-foreground mt-3 inline-block text-sm italic underline-offset-4 hover:underline"
                                >
                                    Tambahkan bio singkat agar profil Anda lebih hidup.
                                </Link>
                            )
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="bg-muted/60 text-muted-foreground inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium">
                                <CalendarDays className="size-3.5" />
                                Bergabung {member_since}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Konten */}
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
                    <aside className="bg-card overflow-hidden rounded-2xl border border-border/60">
                        <div className="border-b border-border/60 px-4 py-3">
                            <h2 className="text-sm font-semibold">Tentang</h2>
                        </div>
                        <dl className="divide-y divide-border/40 text-sm">
                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                <dt className="text-muted-foreground flex items-center gap-2">
                                    <AtSign className="size-3.5" />
                                    Username
                                </dt>
                                <dd className="truncate font-medium">@{user.username}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                <dt className="text-muted-foreground flex items-center gap-2">
                                    <CalendarDays className="size-3.5" />
                                    Bergabung
                                </dt>
                                <dd className="font-medium">{member_since}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                <dt className="text-muted-foreground flex items-center gap-2">
                                    <FileText className="size-3.5" />
                                    Utas
                                </dt>
                                <dd className="font-medium tabular-nums">{counts.posts}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                <dt className="text-muted-foreground flex items-center gap-2">
                                    <MessageSquare className="size-3.5" />
                                    Komentar
                                </dt>
                                <dd className="font-medium tabular-nums">{counts.comments}</dd>
                            </div>
                        </dl>
                        {!is_owner && (
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard.writeText(`${window.location.origin}${profileUrl(user)}`);
                                    toast({
                                        title: 'Tautan disalin',
                                        description: 'Tautan profil sudah disalin ke papan klip.',
                                        variant: 'success',
                                    });
                                }}
                                className="text-muted-foreground hover:text-foreground flex w-full items-center gap-2 border-t border-border/40 px-4 py-3 text-left text-xs font-medium transition-colors"
                            >
                                <Link2 className="size-3.5" />
                                Salin tautan profil
                            </button>
                        )}
                    </aside>

                    {/* Tabs + Content */}
                    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">

                    <nav
                        aria-label="Konten profil"
                        className="flex gap-1 overflow-x-auto border-b border-border/60 px-3 sm:px-4"
                    >
                        {tabs.map(({ key, label, icon: Icon, count }) => {
                            const active = key === tab;
                            return (
                                <Link
                                    key={key}
                                    href={key === 'posts' ? baseUrl : `${baseUrl}?tab=${key}`}
                                    preserveScroll
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'relative inline-flex shrink-0 items-center gap-1.5 px-3 py-3.5 text-sm font-medium transition-colors',
                                        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    <Icon className="size-4" />
                                    {label}
                                    {count !== null && (
                                        <span
                                            className={cn(
                                                'rounded-full px-1.5 py-0.5 text-[11px] tabular-nums',
                                                active ? 'bg-foreground text-background' : 'bg-muted',
                                            )}
                                        >
                                            {count}
                                        </span>
                                    )}
                                    {active && (
                                        <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-foreground" />
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    {isEmpty ? (
                        <div className="px-6 py-16 text-center">
                            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-muted/60">
                                <FileText className="size-6 text-muted-foreground" />
                            </div>
                            <p className="mt-4 text-sm font-medium text-foreground">
                                {is_owner ? EMPTY_TEXT[tab].owner : EMPTY_TEXT[tab].visitor}
                            </p>
                            {is_owner && tab === 'posts' && (
                                <Button asChild size="sm" className="mt-4">
                                    <Link href="/threads/create">Buat Utas</Link>
                                </Button>
                            )}
                        </div>
                    ) : tab === 'comments' && comments ? (
                        <div className="divide-y divide-border/40">
                            {comments.data.map((comment) => (
                                <div key={comment.id} className="px-5 py-4 sm:px-6">
                                    <div className="text-xs text-muted-foreground">
                                        Mengomentari{' '}
                                        {comment.thread ? (
                                            <Link
                                                href={`/threads/${comment.thread.slug}`}
                                                className="font-medium text-foreground hover:underline underline-offset-4"
                                            >
                                                {comment.thread.title}
                                            </Link>
                                        ) : (
                                            <span className="italic">utas yang dihapus</span>
                                        )}
                                        <span className="mx-1.5">·</span>
                                        <time dateTime={comment.created_at}>{relativeTime(comment.created_at)}</time>
                                    </div>
                                    <p className="mt-1.5 line-clamp-3 text-sm text-foreground/90">
                                        {stripHtml(comment.body)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        threads && (
                            <div className="divide-y divide-border/40">
                                {threads.data.map((thread) => (
                                    <div
                                        key={thread.id}
                                        className="group flex items-start justify-between gap-4 px-5 py-4 transition-colors hover:bg-muted/40 sm:px-6"
                                    >
                                        <div className="min-w-0 flex-1 space-y-2">
                                            <Link
                                                href={`/threads/${thread.slug}`}
                                                className="line-clamp-2 font-medium transition-colors group-hover:text-primary group-hover:underline underline-offset-4"
                                            >
                                                {thread.title}
                                            </Link>
                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                                                {thread.user && (
                                                    <Link
                                                        href={profileUrl(thread.user)}
                                                        className="flex items-center gap-1.5 hover:text-foreground transition-colors"
                                                    >
                                                        <Avatar className="size-4">
                                                            {thread.user.avatar && (
                                                                <AvatarImage src={thread.user.avatar} alt={thread.user.name} />
                                                            )}
                                                            <AvatarFallback className="text-[8px]">
                                                                {thread.user.name.slice(0, 2).toUpperCase()}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        {thread.user.name}
                                                    </Link>
                                                )}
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
                                        {is_owner && tab === 'posts' && (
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
                                                    <DropdownMenuItem asChild>
                                                        <Link
                                                            href={`/threads/${thread.slug}/edit`}
                                                            className="flex items-center gap-2 cursor-pointer"
                                                        >
                                                            <Pencil className="size-4" />
                                                            Edit
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        onClick={() => setThreadToDelete(thread)}
                                                        className="text-destructive focus:text-destructive flex items-center gap-2 cursor-pointer"
                                                    >
                                                        <Trash2 className="size-4" />
                                                        Hapus
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )
                    )}

                    {pageData && pageData.last_page > 1 && (
                        <div className="px-5 pb-5 sm:px-6">
                            <Pagination
                                currentPage={pageData.current_page}
                                lastPage={pageData.last_page}
                                prevPageUrl={pageData.prev_page_url}
                                nextPageUrl={pageData.next_page_url}
                            />
                        </div>
                    )}
                </div>
                </div>
            </div>

            <ConfirmDialog
                open={threadToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setThreadToDelete(null);
                }}
                title="Hapus Utas"
                description="Apakah Anda yakin ingin menghapus utas ini? Tindakan ini tidak bisa dibatalkan."
                confirmText="Hapus"
                onConfirm={handleDeleteThread}
            />
        </SimpleLayout>
    );
}
