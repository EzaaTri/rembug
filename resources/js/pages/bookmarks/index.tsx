import { Head, Link } from '@inertiajs/react';
import { ThreadRow } from '@/components/threads/ThreadRow';
import { Pagination } from '@/components/threads/Pagination';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { Bookmark } from 'lucide-react';

type Thread = {
  id: number;
  title: string;
  body: string;
  slug: string;
  is_pinned: boolean;
  is_locked: boolean;
  image_url: string | null;
  comments_count: number;
  votes_count: number;
  views_count: number;
  last_activity_at: string | null;
  likes_count: number;
  is_liked: boolean;
  is_bookmarked: boolean;
  user: { id: number; name: string; username: string | null; avatar: string | null };
  tags?: { id: number; name: string; slug: string }[];
};

type Paginated<T> = {
  data: T[];
  total: number;
  current_page: number;
  last_page: number;
  prev_page_url: string | null;
  next_page_url: string | null;
};

type Props = {
  threads: Paginated<Thread>;
};

export default function BookmarksIndex({ threads }: Props) {
  return (
    <WithSidebarLayout>
      <Head title="Diskusi Tersimpan" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 sm:px-6 overflow-x-hidden">
        <div className="pt-10 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Bookmark className="size-5" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
                Diskusi Tersimpan
              </h1>
              <p className="text-muted-foreground mt-1 text-sm">
                {threads.total} diskusi yang Anda simpan untuk dibaca nanti.
              </p>
            </div>
          </div>
        </div>

        <section aria-label="Daftar diskusi tersimpan" className="pb-20">
          {threads.data.length === 0 ? (
            <div className="border-border border rounded-xl p-12 sm:p-16 text-center">
              <Bookmark className="mx-auto size-12 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">
                Belum ada diskusi tersimpan.
              </p>
              <p className="text-muted-foreground mx-auto mt-2 max-w-sm text-sm">
                Klik ikon bookmark pada diskusi menarik untuk menyimpannya di sini.
              </p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-border border-t border-border">
                {threads.data.map((thread: Thread) => (
                  <ThreadRow key={thread.id} thread={thread} />
                ))}
              </ul>
              <Pagination meta={threads} />
            </>
          )}
        </section>
      </main>
    </WithSidebarLayout>
  );
}
