import SimpleLayout from '@/layouts/simple-layout';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageSquare, Eye, ExternalLink, Settings } from 'lucide-react';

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
    stats: {
        threads_count: number;
        comments_count: number;
        total_views: number;
    };
};

export default function Profile({ threads, stats }: Props) {
    const { auth } = usePage<SharedData>().props;
    const user = auth?.user ?? null;

    if (!user) {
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

    return (
        <SimpleLayout>
            <Head title="Profil" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6">
                {/* Header Profil */}
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                        <Avatar className="size-24">
                            {user.avatar ? (
                                <AvatarImage src={user.avatar} alt={user.name} />
                            ) : (
                                <AvatarFallback className="text-lg font-semibold">
                                    {user.name
                                        .split(' ')
                                        .map((n: string) => n[0])
                                        .join('')
                                        .toUpperCase()}
                                </AvatarFallback>
                            )}
                        </Avatar>
                        <div>
                            <h1 className="text-3xl font-bold">{user.name}</h1>
                            <p className="text-muted-foreground">@{user.username || user.email}</p>
                            {user.bio && (
                                <p className="mt-2 text-sm text-muted-foreground max-w-md">{user.bio}</p>
                            )}
                        </div>
                    </div>
                    <Button asChild variant="outline" size="sm">
                        <Link href="/settings/profile" className="flex items-center gap-2">
                            <Settings className="size-4" />
                            Edit Profil
                        </Link>
                    </Button>
                </div>

                {/* Stats Grid */}
                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border bg-card p-6">
                        <div className="text-sm font-medium text-muted-foreground">Total Postingan</div>
                        <div className="mt-2 text-4xl font-bold tracking-tight">{stats.threads_count}</div>
                    </div>
                    <div className="rounded-lg border bg-card p-6">
                        <div className="text-sm font-medium text-muted-foreground">Total Komentar</div>
                        <div className="mt-2 text-4xl font-bold tracking-tight">{stats.comments_count}</div>
                    </div>
                    <div className="rounded-lg border bg-card p-6">
                        <div className="text-sm font-medium text-muted-foreground">Total Dilihat</div>
                        <div className="mt-2 text-4xl font-bold tracking-tight">{stats.total_views}</div>
                    </div>
                </div>

                {/* Postingan Saya */}
                <div className="rounded-lg border bg-card overflow-hidden">
                    <div className="border-b px-6 py-4">
                        <h2 className="font-semibold text-lg">Postingan Terbaru Saya</h2>
                    </div>

                    {threads.length === 0 ? (
                        <div className="p-12 text-center">
                            <p className="text-muted-foreground mb-4">Belum ada postingan.</p>
                            <Button asChild size="sm">
                                <Link href="/threads/create">Buat Postingan Pertama</Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {threads.map((thread) => (
                                <div
                                    key={thread.id}
                                    className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-muted/50"
                                >
                                    <div className="min-w-0 flex-1">
                                        <Link
                                            href={`/threads/${thread.slug}`}
                                            className="font-medium hover:underline line-clamp-2"
                                        >
                                            {thread.title}
                                        </Link>
                                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                            {thread.tags && thread.tags.length > 0 && (
                                                <>
                                                    {thread.tags.slice(0, 2).map((tag) => (
                                                        <span key={tag.id} className="rounded bg-muted px-2 py-1 font-medium">
                                                            #{tag.name}
                                                        </span>
                                                    ))}
                                                </>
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
                                    <Button asChild variant="ghost" size="sm">
                                        <Link href={`/threads/${thread.slug}`}>
                                            <ExternalLink className="size-4" />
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
