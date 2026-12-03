import { Input } from '@/components/ui/input';
import { Head, Link, router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { ThreadRow } from '@/components/threads/ThreadRow';
import { Pagination } from '@/components/threads/Pagination';
import { useState, FormEvent } from 'react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { cn } from '@/lib/utils';

type Thread = {
  id: number;
  title: string;
  slug: string;
  is_pinned: boolean;
  is_locked: boolean;
  comments_count: number;
  votes_count: number;
  views_count: number;
  last_activity_at: string | null;
  likes_count: number;
  is_liked: boolean;
  is_bookmarked: boolean;
  user: { id: number; name: string; username: string | null; avatar: string | null };
};

type Tag = { id: number; name: string; slug: string; threads_count: number };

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
  tags: Tag[];
  activeTag: string | null;
  search: string | null;
};

export default function Index({ threads, tags, activeTag, search }: Props) {
  const [searchInput, setSearchInput] = useState(search || '');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const query: Record<string, string | null> = {
      search: searchInput.trim() || null,
      tag: activeTag,
    };
    router.get('/', query, { preserveScroll: true });
  };

  const clearSearch = () => {
    setSearchInput('');
    router.get('/', { tag: activeTag }, { preserveScroll: true });
  };

  return (
    <WithSidebarLayout>
      <Head title="Semua Diskusi" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 sm:px-6 overflow-x-hidden">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-10 pb-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
                Semua Diskusi
              </h1>
              <p className="text-muted-foreground mt-1.5 text-sm">
                {threads.total} diskusi ditemukan
              </p>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="w-full sm:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Cari diskusi..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-10 pr-10 w-full sm:w-64"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </form>
          </div>

          {tags.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground text-xs font-medium">Tag:</span>
              {tags.map((tag) => (
                <Link
                  key={tag.id}
                  href={
                    activeTag === tag.slug
                      ? `/?${new URLSearchParams(
                          Object.entries({
                            search,
                          }).filter(([, v]) => v) as [string, string][],
                        ).toString()}`
                      : `/?${new URLSearchParams(
                          Object.entries({
                            tag: tag.slug,
                            search,
                          }).filter(([, v]) => v) as [string, string][],
                        ).toString()}`
                  }
                  preserveScroll
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium border transition-colors',
                    activeTag === tag.slug
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-muted text-muted-foreground border-border hover:bg-muted/80',
                  )}
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}

          <section aria-label="Daftar diskusi" className="pb-20">
            {threads.data.length === 0 ? (
              <div className="border-border border rounded-xl p-12 sm:p-16 text-center">
                <p className="text-sm font-medium text-muted-foreground">
                  Belum ada diskusi.
                </p>
                <p className="text-muted-foreground mx-auto mt-2 max-w-sm text-sm">
                  Jadilah yang pertama membuka topik baru.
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
