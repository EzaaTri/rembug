import { Head, Link, usePage } from '@inertiajs/react';
import { Check, Lock, Share2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import echo from '@/echo';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  best_comment_id?: string | null;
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

type SeoMeta = {
  title: string;
  description: string;
  image: string;
  url: string;
};

type Props = {
  thread: Thread;
  seo?: SeoMeta;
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

type CommentItem = Thread['comments'][number];

function hasComment(list: CommentItem[], id: string): boolean {
  for (const item of list) {
    if (item.id === id) return true;
    if (item.replies?.length && hasComment(item.replies, id)) return true;
  }
  return false;
}

function insertComment(list: CommentItem[], incoming: CommentItem): CommentItem[] {
  if (hasComment(list, incoming.id)) {
    return list;
  }

  if (!incoming.parent_id) {
    return [...list, incoming];
  }

  return list.map((item) => {
    if (item.id === incoming.parent_id) {
      return {
        ...item,
        replies: [...(item.replies ?? []), incoming],
      };
    }
    if (item.replies?.length) {
      return {
        ...item,
        replies: insertComment(item.replies, incoming),
      };
    }
    return item;
  });
}

function updateCommentBody(list: CommentItem[], commentId: string, body: string): CommentItem[] {
  return list.map((item) => ({
    ...item,
    body: item.id === commentId ? body : item.body,
    replies: item.replies?.length ? updateCommentBody(item.replies, commentId, body) : [],
  }));
}

function removeComment(list: CommentItem[], commentId: string): CommentItem[] {
  return list
    .filter((item) => item.id !== commentId)
    .map((item) => ({
      ...item,
      replies: item.replies?.length ? removeComment(item.replies, commentId) : [],
    }));
}

function updateCommentLikes(list: CommentItem[], commentId: string, likesCount: number): CommentItem[] {
  return list.map((item) => ({
    ...item,
    likes_count: item.id === commentId ? likesCount : item.likes_count,
    replies: item.replies?.length ? updateCommentLikes(item.replies, commentId, likesCount) : [],
  }));
}

export default function Show({ thread, seo }: Props) {
  const { auth, csrf_token } = usePage<{
    auth?: { user?: { id: string; role?: string } | null };
    csrf_token?: string;
  }>().props;
  const [comments, setComments] = useState<CommentItem[]>(thread.comments);
  const [commentsCount, setCommentsCount] = useState<number>(thread.comments_count);
  const [likesCount, setLikesCount] = useState<number>(thread.likes_count ?? 0);
  const [bestCommentId, setBestCommentId] = useState<string | null>(thread.best_comment_id ?? null);
  const [commentSort, setCommentSort] = useState<'newest' | 'oldest'>('newest');
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const canMarkBestAnswer = Boolean(
    auth?.user &&
      (auth.user.id === thread.user.id || auth.user.role === 'admin' || auth.user.role === 'superadmin'),
  );

  useEffect(() => {
    setComments(thread.comments);
    setCommentsCount(thread.comments_count);
    setLikesCount(thread.likes_count ?? 0);
    setBestCommentId(thread.best_comment_id ?? null);
  }, [thread.comments, thread.comments_count, thread.likes_count, thread.best_comment_id]);

  useEffect(() => {
    const channelName = `thread.${thread.id}`;
    const channel = echo.channel(channelName);

    channel
      .listen('.comment.created', (payload: { comment: CommentItem; comments_count: number }) => {
        if (!payload?.comment?.id) return;
        setComments((prev) => insertComment(prev, { ...payload.comment, replies: payload.comment.replies ?? [] }));
        if (typeof payload.comments_count === 'number') {
          setCommentsCount(payload.comments_count);
        }
      })
      .listen('.comment.updated', (payload: { comment_id: string; body: string }) => {
        if (!payload?.comment_id) return;
        setComments((prev) => updateCommentBody(prev, payload.comment_id, payload.body));
      })
      .listen('.comment.deleted', (payload: { comment_id: string; comments_count: number }) => {
        if (!payload?.comment_id) return;
        setComments((prev) => removeComment(prev, payload.comment_id));
        if (typeof payload.comments_count === 'number') {
          setCommentsCount(payload.comments_count);
        }
      })
      .listen('.comment.like.updated', (payload: { comment_id: string; likes_count: number }) => {
        if (!payload?.comment_id || typeof payload.likes_count !== 'number') return;
        setComments((prev) => updateCommentLikes(prev, payload.comment_id, payload.likes_count));
      })
      .listen('.thread.like.updated', (payload: { likes_count: number }) => {
        if (typeof payload?.likes_count === 'number') {
          setLikesCount(payload.likes_count);
        }
      })
      .listen('.best-answer.updated', (payload: { best_comment_id: string | null }) => {
        setBestCommentId(payload?.best_comment_id ?? null);
      });

    return () => {
      echo.leaveChannel(channelName);
    };
  }, [thread.id]);

  const handleToggleBestAnswer = async (commentId: string) => {
    if (!csrf_token) return;
    try {
      const res = await fetch(`/threads/${thread.slug}/best-answer/${commentId}`, {
        method: 'PATCH',
        headers: {
          'X-CSRF-TOKEN': csrf_token,
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setBestCommentId(data.best_comment_id ?? null);
      toast({
        title: data.best_comment_id ? 'Solusi ditandai' : 'Tanda solusi dihapus',
        description: data.best_comment_id
          ? 'Komentar ini ditandai sebagai solusi untuk utas Anda.'
          : 'Tanda solusi telah dibatalkan.',
        variant: 'success',
      });
    } catch {
      toast({
        title: 'Gagal',
        description: 'Tidak dapat memperbarui tanda solusi.',
        variant: 'destructive',
      });
    }
  };

  // Cek apakah komentar atau salah satu balasannya adalah solusi
  const containsCommentId = (item: Thread['comments'][number], targetId: string): boolean => {
    if (item.id === targetId) return true;
    return (item.replies ?? []).some((reply) => containsCommentId(reply, targetId));
  };

  // Urutkan komentar: solusi selalu di paling atas, sisanya sesuai Terbaru/Terlama
  const topLevelComments = useMemo(() => {
    const sortRepliesWithBestFirst = (list: Thread['comments']): Thread['comments'] => {
      return [...list]
        .map((c) => ({
          ...c,
          replies: c.replies?.length ? sortRepliesWithBestFirst(c.replies) : [],
        }))
        .sort((a, b) => {
          if (bestCommentId) {
            const aHasBest = containsCommentId(a, bestCommentId);
            const bHasBest = containsCommentId(b, bestCommentId);
            if (aHasBest && !bHasBest) return -1;
            if (!aHasBest && bHasBest) return 1;
          }
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        });
    };

    const roots = comments
      .filter((c) => !c.parent_id)
      .map((c) => ({
        ...c,
        replies: c.replies?.length ? sortRepliesWithBestFirst(c.replies) : [],
      }));

    return roots.sort((a, b) => {
      if (bestCommentId) {
        const aHasBest = containsCommentId(a, bestCommentId);
        const bHasBest = containsCommentId(b, bestCommentId);
        if (aHasBest && !bHasBest) return -1;
        if (!aHasBest && bHasBest) return 1;
      }

      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return commentSort === 'newest' ? -diff : diff;
    });
  }, [comments, bestCommentId, commentSort]);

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
      <Head title={thread.title}>
        {seo ? <meta head-key="description" name="description" content={seo.description} /> : null}
        {seo ? <meta head-key="og:type" property="og:type" content="article" /> : null}
        {seo ? <meta head-key="og:title" property="og:title" content={seo.title} /> : null}
        {seo ? <meta head-key="og:description" property="og:description" content={seo.description} /> : null}
        {seo ? <meta head-key="og:image" property="og:image" content={seo.image} /> : null}
        {seo ? <meta head-key="og:url" property="og:url" content={seo.url} /> : null}
        {seo ? <meta head-key="twitter:card" name="twitter:card" content="summary_large_image" /> : null}
        {seo ? <meta head-key="twitter:title" name="twitter:title" content={seo.title} /> : null}
        {seo ? <meta head-key="twitter:description" name="twitter:description" content={seo.description} /> : null}
        {seo ? <meta head-key="twitter:image" name="twitter:image" content={seo.image} /> : null}
      </Head>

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
                likesCount={likesCount}
                isBookmarked={thread.is_bookmarked ?? false}
              />
              <Button variant="outline" size="sm" onClick={handleCopyLink} className="ml-auto">
                {copied ? <Check className="size-4 text-emerald-500" /> : <Share2 className="size-4" />}
                {copied ? 'Tautan disalin' : 'Bagikan'}
              </Button>
            </div>

            <section className="mb-10">
              <div className="mb-6 flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">
                  {commentsCount} komentar
                </h2>

                {topLevelComments.length > 0 && (
                  <Select
                    value={commentSort}
                    onValueChange={(value) => setCommentSort(value as 'newest' | 'oldest')}
                  >
                    <SelectTrigger className="h-8 w-auto min-w-[110px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                      <SelectItem value="newest">Terbaru</SelectItem>
                      <SelectItem value="oldest">Terlama</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="mb-8">
                {thread.is_locked ? (
                  <div className="border-border bg-muted/40 text-muted-foreground flex items-center gap-3 rounded-xl border px-4 py-3.5 text-sm">
                    <Lock className="size-4 shrink-0" />
                    <span>Utas ini dikunci sehingga kolom komentar ditutup.</span>
                  </div>
                ) : (
                  <CommentForm threadSlug={thread.slug} />
                )}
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
                      {thread.is_locked
                        ? 'Belum ada komentar pada utas ini.'
                        : 'Belum ada komentar. Jadilah yang pertama berkomentar!'}
                    </p>
                  </div>
                ) : (
                  <CommentTree
                    comments={topLevelComments}
                    threadSlug={thread.slug}
                    isLocked={thread.is_locked}
                    bestCommentId={bestCommentId}
                    canMarkBestAnswer={canMarkBestAnswer}
                    onToggleBestAnswer={handleToggleBestAnswer}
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
                  <img src={thread.user.avatar} alt={thread.user.name} loading="lazy" decoding="async" className="size-12 rounded-full object-cover" />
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
