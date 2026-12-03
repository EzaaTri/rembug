import { Head, Link, usePage } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { ThreadHeader } from '@/components/threads/ThreadHeader';
import { ThreadMeta } from '@/components/threads/ThreadMeta';
import { CommentTree } from '@/components/threads/CommentTree';
import { CommentForm } from '@/components/threads/CommentForm';

type Thread = {
  id: number;
  title: string;
  slug: string;
  body: string;
  is_pinned: boolean;
  is_locked: boolean;
  views_count: number;
  comments_count: number;
  votes_count: number;
  last_activity_at: string | null;
  created_at: string;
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
    <>
      <Head title={thread.title} />

      <div className="bg-background text-foreground flex min-h-screen flex-col">
        <ThreadHeader thread={thread} />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <ThreadMeta
            thread={thread}
            formatDate={formatDate}
            relativeTime={relativeTime}
          />

          <section className="mb-10">
            <h2 className="mb-6 text-xl font-semibold">
              {thread.comments_count} komentar
            </h2>

            <div className="mb-8">
              <CommentForm threadId={thread.id} />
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
                  threadId={thread.id}
                  formatDate={formatDate}
                  relativeTime={relativeTime}
                />
              )}
            </div>
          </section>
        </main>

        <footer className="border-border border-t">
          <div className="text-muted-foreground mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs sm:px-6">
            <span>Rembug</span>
            <Link
              href="#"
              className="hover:text-foreground underline-offset-4 hover:underline"
            >
              Kembali ke atas
            </Link>
          </div>
        </footer>
      </div>
    </>
  );
}
