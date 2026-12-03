import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAppearance } from '@/hooks/use-appearance';
import { Head, Link, usePage } from '@inertiajs/react';
import { Moon, Sun } from 'lucide-react';
import { CategoryNav } from '@/components/threads/CategoryNav';
import { ThreadRow } from '@/components/threads/ThreadRow';
import { Pagination } from '@/components/threads/Pagination';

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
};

type SharedProps = {
  auth: { user: { name: string; username: string | null; avatar: string | null } | null };
};

function categoryDisplayName(name: string): string {
  return name === 'Pengumuman' ? 'Postingan' : name;
}

export default function Index({ threads, categories, activeCategory }: Props) {
  const { auth } = usePage<SharedProps>().props;
  const { appearance, updateAppearance } = useAppearance();
  const isDark =
    appearance === 'dark' ||
    (appearance === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const active = categories.find((category) => category.slug === activeCategory) ?? null;
  const userAvatar = auth?.user?.avatar ?? null;
  const userName = auth?.user?.name ?? '';

  return (
    <>
      <Head title={active ? `${categoryDisplayName(active.name)} — Rembug` : 'Rembug — Ruang Postingan'} />

      <div className="bg-background text-foreground flex min-h-screen flex-col">
        <header className="border-border bg-background sticky top-0 z-20 border-b">
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
            <Link href="/" className="flex items-baseline gap-2.5">
              <span className="text-[17px] font-semibold tracking-tight">Rembug</span>
            </Link>

            <div className="ml-auto flex items-center gap-1.5">
              <button
                onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 place-items-center rounded-md transition-colors"
              >
                {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
              {auth?.user ? (
                <>
                  <Link
                    href="/profile"
                    className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-3 py-2 transition-colors"
                  >
                    <Avatar className="size-8">
                      {userAvatar ? (
                        <AvatarImage src={userAvatar} alt={userName} />
                      ) : (
                        <AvatarFallback>{userName.charAt(0)}</AvatarFallback>
                      )}
                    </Avatar>
                  </Link>
                  <Button asChild size="sm">
                    <Link href="/threads/create">Buat Postingan</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-3 py-2 text-sm transition-colors"
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/register"
                    className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-90"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 overflow-x-hidden">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pt-10 pb-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
                {active ? categoryDisplayName(active.name) : 'Semua Postingan'}
              </h1>
              <p className="text-muted-foreground mt-1.5 text-sm">
                {threads.total} postingan{active ? ' di kategori ini' : ` di ${categories.length} kategori`}
              </p>
            </div>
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
      </div>
    </>
  );
}
