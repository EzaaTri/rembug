import { Head, Link } from '@inertiajs/react';
import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { profileUrl } from '@/lib/profile-url';
import { TableOfContents } from '@/components/ui/table-of-contents';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { ThreadMeta } from '@/components/threads/ThreadMeta';
import { CommentTree } from '@/components/threads/CommentTree';
import { CommentForm } from '@/components/threads/CommentForm';
import { ThreadActions } from '@/components/threads/ThreadActions';

type Thread = {
  id: string;
  title: string;
  slug: string;
  body: string;
  image_url: string | null;
  images?: { id: string; image_url: string; sort_order?: number }[];
  is_pinned: boolean;
  is_locked: boolean;
  views_count: number;
  comments_count: number;
  votes_count: number;
  last_activity_at: string | null;
  created_at: string;
  likes_count: number;
  is_liked: boolean;
  is_bookmarked: boolean;
  user: {
    id: string;
    name: string;
    username: string;
    avatar: string | null;
  };
  tags?: { id: string; name: string; slug: string }[];
  comments: {
    id: string;
    body: string;
    created_at: string;
    parent_id: string | null;
    user: {
      id: string;
      name: string;
      username: string;
      avatar: string | null;
    };
    likes_count: number;
    is_liked: boolean;
    replies: Thread['comments'];
  }[];
};

type Props = {
  thread: Thread;
};

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function relativeTime(value: string): string {
  const now = Date.now();
  const past = new Date(value).getTime();
  const diff = now - past;

  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;

  if (diff < minute) return 'baru saja';
  if (diff < hour) return `${Math.floor(diff / minute)} menit lalu`;
  if (diff < day) return `${Math.floor(diff / hour)} jam lalu`;
  if (diff < week) return `${Math.floor(diff / day)} hari lalu`;

  return formatDate(value);
}

export default function Show({ thread }: Props) {
  const topLevelComments = thread.comments.filter((c) => !c.parent_id);
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast({
        title: 'Tautan disalin',
        description: 'Tautan utas berhasil disalin ke clipboard.',
        variant: 'success',
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: 'Gagal menyalin',
        description: 'Tidak dapat menyalin tautan.',
        variant: 'destructive',
      });
    }
  };

  return (
    <WithSidebarLayout>
      <Head title={thread.title} />

      <main className="mx-auto w-full max-w-7xl flex-1 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          <div className="lg:col-span-8 min-w-0">
            <ThreadMeta
              thread={thread}
              formatDate={formatDate}
              relativeTime={relativeTime}
            />

            <TableOfContents body={thread.body} className="mb-8" />

            {/* Footer: like, bookmark, bagikan di bawah isi */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3 pt-4 sm:mb-10 sm:pt-5 border-t border-border/50">
              <ThreadActions
                threadSlug={thread.slug}
                threadTitle={thread.title}
                isLiked={thread.is_liked ?? false}
                likesCount={thread.likes_count ?? 0}
                isBookmarked={thread.is_bookmarked ?? false}
              />
              <Button variant="outline" size="sm" onClick={handleCopyLink} className="ml-auto">
                {copied ? <Check className="size-4 text-emerald-500" /> : <Share2 className="size-4" />}
                {copied ? 'Tautan disalin' : 'Bagikan'}
              </Button>
            </div>

            <section className="mb-10">
              <h2 className="mb-6 text-xl font-semibold">
                {thread.comments_count} komentar
              </h2>

              <div className="mb-8">
                <CommentForm threadSlug={thread.slug} />
              </div>

              <div className="space-y-8">
                {topLevelComments.length === 0 ? (
                  <div className="border-border rounded-lg border p-8 text-center">
                    <svg
                      className="text-muted-foreground mx-auto size-12"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <p className="mt-4 text-muted-foreground text-sm">
                      Belum ada komentar. Jadilah yang pertama berkomentar!
                    </p>
                  </div>
                ) : (
                  <CommentTree
                    comments={topLevelComments}
                    threadSlug={thread.slug}
                    formatDate={formatDate}
                    relativeTime={relativeTime}
                  />
                )}
              </div>
            </section>
          </div>

          <aside className="hidden lg:block lg:col-span-4 space-y-6">
            <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-xs">
              <h2 className="font-semibold text-base mb-3">Tentang Penulis</h2>
              <div className="flex items-center gap-3 mb-4">
                {thread.user.avatar ? (
                  <img src={thread.user.avatar} alt={thread.user.name} className="size-12 rounded-full object-cover" />
                ) : (
                  <div className="size-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                    {thread.user.name.charAt(0)}
                  </div>
                )}
                <Link href={profileUrl(thread.user)} className="group/author">
                  <div className="font-semibold text-sm group-hover/author:underline underline-offset-4">{thread.user.name}</div>
                  <div className="text-muted-foreground text-xs">@{thread.user.username || 'user'}</div>
                </Link>
              </div>
              <div className="border-t border-border/50 pt-4 text-xs text-muted-foreground space-y-2">
                    <div className="flex justify-between">
                      <span>Dibuat pada</span>
                      <span className="text-foreground">{formatDate(thread.created_at)}</span>
                    </div>
                  </div>
            </div>

            {thread.tags && thread.tags.length > 0 && (
              <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-xs">
                <h2 className="font-semibold text-base mb-3">Tag Utas</h2>
                <div className="flex flex-wrap gap-2">
                  {thread.tags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/?tag=${tag.slug}`}
                      className="rounded-lg bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      #{tag.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>
    </WithSidebarLayout>
  );
}
