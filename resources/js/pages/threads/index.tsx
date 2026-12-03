import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useAppearance } from '@/hooks/use-appearance';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Moon, Sun, Search, X } from 'lucide-react';
import { CategoryNav } from '@/components/threads/CategoryNav';
import { ThreadRow } from '@/components/threads/ThreadRow';
import { Pagination } from '@/components/threads/Pagination';
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown';
import { useState, FormEvent } from 'react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';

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
  category: { id: number; name: string; slug: string };
};

type Category = { id: number; name: string; slug: string; threads_count: number };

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
  categories: Category[];
  activeCategory: string | null;
  search: string | null;
};

type SharedProps = {
  auth: { user: { name: string; username: string | null; avatar: string | null } | null };
};

function categoryDisplayName(name: string): string {
  return name === 'Pengumuman' ? 'Postingan' : name;
}

export default function Index({ threads, categories, activeCategory, search }: Props) {
  const { auth } = usePage<SharedProps>().props;
  const { appearance, updateAppearance } = useAppearance();
  const [searchInput, setSearchInput] = useState(search || '');
  const isDark =
    appearance === 'dark' ||
    (appearance === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const active = categories.find((category) => category.slug === activeCategory) ?? null;
  const userAvatar = auth?.user?.avatar ?? null;
  const userName = auth?.user?.name ?? '';

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const query: Record<string, string | null> = {
      search: searchInput.trim() || null,
      category: activeCategory,
    };
    router.get('/', query, { preserveScroll: true });
  };

  const clearSearch = () => {
    setSearchInput('');
    router.get('/', { category: activeCategory }, { preserveScroll: true });
  };

  return (
    <WithSidebarLayout>
      <Head title={active ? categoryDisplayName(active.name) : 'Ruang Postingan'} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 overflow-x-hidden">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-10 pb-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
                {active ? categoryDisplayName(active.name) : 'Semua Postingan'}
              </h1>
              <p className="text-muted-foreground mt-1.5 text-sm">
                {threads.total} postingan{active ? ' di kategori ini' : ` di ${categories.length} kategori`}
              </p>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="w-full sm:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Cari postingan..."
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

          <CategoryNav
            categories={categories}
            activeCategory={activeCategory}
            total={threads.total}
            variant="chips"
          />

          <div className="grid grid-cols-1 gap-x-12 gap-y-10 pb-20 lg:grid-cols-[minmax(0,1fr)_15rem]">
            <section aria-label="Daftar postingan">
              {threads.data.length === 0 ? (
                <div className="border-border border-t rounded-xl p-12 sm:p-16 text-center">
                  <p className="text-sm font-medium text-muted-foreground">
                    {active ? `Belum ada postingan di ${active.name}.` : 'Belum ada postingan.'}
                  </p>
                  <p className="text-muted-foreground mx-auto mt-2 max-w-sm text-sm">
                    Jadilah yang pertama membuka topik, atau lihat postingan yang sudah berjalan.
                  </p>
                  {active && (
                    <Link
                      href="/"
                      className="decoration-border hover:decoration-foreground mt-4 inline-block text-sm underline underline-offset-4"
                    >
                      Lihat semua postingan
                    </Link>
                  )}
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

            <aside aria-label="Kategori" className="hidden lg:block">
              <div className="sticky top-20">
                <CategoryNav
                  categories={categories}
                  activeCategory={activeCategory}
                  total={threads.total}
                  variant="list"
                />
              </div>
            </aside>
          </div>
        </main>
    </WithSidebarLayout>
  );
}
