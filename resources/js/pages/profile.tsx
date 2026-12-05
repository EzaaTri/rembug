import SimpleLayout from '@/layouts/simple-layout';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    MessageSquare,
    Eye,
    Heart,
    Bookmark,
    Settings,
    FileText,
    CalendarDays,
    BadgeCheck,
    ChevronRight,
} from 'lucide-react';

type Thread = {
    id: number;
    title: string;
    slug: string;
    comments_count: number;
    views_count: number;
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
                <div className="relative h-36 sm:h-44 w-full overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500">
                    <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_25%_40%,rgba(255,255,255,0.4),transparent_50%),radial-gradient(circle_at_75%_60%,rgba(255,255,255,0.3),transparent_40%)]" />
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
                                {currentUser.email_verified_at && (
                                    <BadgeCheck className="size-5 text-blue-500" aria-label="Terverifikasi" />
                                )}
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

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {[
                        { label: 'Postingan', value: stats.threads_count, icon: FileText },
                        { label: 'Komentar', value: stats.comments_count, icon: MessageSquare },
                        { label: 'Like', value: stats.likes_count, icon: Heart },
                        { label: 'Simpan', value: stats.bookmarks_count, icon: Bookmark },
                        { label: 'Dilihat', value: stats.total_views, icon: Eye },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="rounded-xl border border-border/60 bg-card p-4"
                        >
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <item.icon className="size-4" />
                                <span className="text-xs font-medium">{item.label}</span>
                            </div>
                            <div className="mt-2 text-2xl font-bold tabular-nums tracking-tight">
                                {item.value}
                            </div>
                        </div>
                    ))}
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
                                            <span className="flex items-center gap-1">
                                                <Eye className="size-3" />
                                                {thread.views_count}
                                            </span>
                                        </div>
                                    </div>
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="sm"
                                        className="shrink-0 text-muted-foreground/50 group-hover:text-foreground"
                                    >
                                        <Link href={`/threads/${thread.slug}`} aria-label={`Buka ${thread.title}`}>
                                            <ChevronRight className="size-4" />
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </SimpleLayout>
    );
}
