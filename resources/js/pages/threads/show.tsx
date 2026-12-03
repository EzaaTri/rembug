import { Head, Link } from '@inertiajs/react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { ThreadMeta } from '@/components/threads/ThreadMeta';
import { CommentTree } from '@/components/threads/CommentTree';
import { CommentForm } from '@/components/threads/CommentForm';
import { ThreadActions } from '@/components/threads/ThreadActions';

type Thread = {
  id: number;
  title: string;
  slug: string;
  body: string;
  image_url: string | null;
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
    id: number;
    name: string;
    username: string | null;
    avatar: string | null;
  };
  category: { id: number; name: string; slug: string };
  comments: {
    id: number;
    body: string;
    created_at: string;
    parent_id: number | null;
    user: {
      id: number;
      name: string;
      username: string | null;
      avatar: string | null;
    };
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

  return (
    <WithSidebarLayout>
      <Head title={thread.title} />

      <main className="mx-auto w-full max-w-4xl flex-1 py-8">
        <ThreadMeta
          thread={thread}
          formatDate={formatDate}
          relativeTime={relativeTime}
        />

        {/* Footer: like, bookmark di bawah isi */}
        <div className="mb-10 flex items-center justify-between gap-3 pt-5 border-t border-border/50">
          <ThreadActions
            threadSlug={thread.slug}
            isLiked={thread.is_liked ?? false}
            likesCount={thread.likes_count ?? 0}
            isBookmarked={thread.is_bookmarked ?? false}
          />

          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 hover:underline"
          >
            Kembali ke beranda
          </Link>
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
                  Belum ada komentar. Jadilah yang pertama berdiskusi!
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
      </main>
    </WithSidebarLayout>
  );
}
