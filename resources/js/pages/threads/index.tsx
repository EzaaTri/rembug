import { Head, Link, router } from '@inertiajs/react';
import { ThreadRow } from '@/components/threads/ThreadRow';
import { MobileFilterSheet } from '@/components/threads/MobileFilterSheet';
import { SidebarWidgets, type TrendingThread } from '@/components/threads/SidebarWidgets';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { useState, FormEvent, useEffect } from 'react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';

type Thread = {
  id: string;
  title: string;
  body: string;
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
  image_url: string | null;
  images?: { id: string; image_url: string; sort_order?: number }[];
  user: { id: string; name: string; username: string; avatar: string | null };
};

type Tag = { id: string; name: string; slug: string; threads_count: number };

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
  trendingThreads?: TrendingThread[];
  activeTag: string | null;
  search: string | null;
  sort: string | null;
  period?: string | null;
};

export default function Index({
  threads,
  tags,
  trendingThreads = [],
  activeTag,
  search,
  sort,
  period = 'all',
}: Props) {
  const [searchInput, setSearchInput] = useState(search || '');
  const [searchResults, setSearchResults] = useState<Thread[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [filterSort, setFilterSort] = useState<string>(sort || 'latest');
  const [filterPeriod, setFilterPeriod] = useState<string>(period || 'all');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  
  // State untuk infinite scroll
  const [allThreads, setAllThreads] = useState<Thread[]>(threads.data);
  const [currentPage, setCurrentPage] = useState(threads.current_page);
  const [hasMore, setHasMore] = useState(threads.next_page_url !== null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Reset daftar utas & sinkronkan filter saat props berubah (misal dari sidebar)
  useEffect(() => {
    setAllThreads(threads.data);
    setCurrentPage(threads.current_page);
    setHasMore(threads.next_page_url !== null);
  }, [threads]);

  useEffect(() => {
    setFilterSort(sort || 'latest');
  }, [sort]);

  useEffect(() => {
    setFilterPeriod(period || 'all');
  }, [period]);

  useEffect(() => {
    setSearchInput(search || '');
  }, [search]);

  // Pantau posisi scroll untuk tombol kembali ke atas
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Muat halaman utas berikutnya saat scroll ke bawah
  const loadMoreThreads = async () => {
    if (isLoadingMore || !hasMore) return;

    setIsLoadingMore(true);
    const nextPage = currentPage + 1;
    const params = new URLSearchParams();
    params.set('page', nextPage.toString());
    if (activeTag) params.set('tag', activeTag);
    if (search) params.set('search', search);
    if (filterSort) params.set('sort', filterSort);
    if (filterPeriod && filterPeriod !== 'all') params.set('period', filterPeriod);

    try {
      const response = await fetch(`/api/threads?${params.toString()}`, {
        headers: {
          'Accept': 'application/json',
        },
      });
      const data = await response.json();
      
      if (data && data.data) {
        setAllThreads((prev) => [...prev, ...data.data]);
        setCurrentPage(data.current_page);
        setHasMore(data.next_page_url !== null);
      }
    } catch (error) {
      console.error('Failed to load more threads:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Observer untuk memicu infinite scroll otomatis
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          loadMoreThreads();
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    const sentinel = document.getElementById('scroll-sentinel');
    if (sentinel) observer.observe(sentinel);

    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, currentPage, activeTag, search, filterSort, filterPeriod]);

  // Realtime search dengan debounce
  useEffect(() => {
    if (searchInput.trim().length > 0) {
      const timer = setTimeout(() => {
        fetch(`/api/threads/search?q=${encodeURIComponent(searchInput)}&limit=5`)
          .then((res) => res.json())
          .then((data) => {
            setSearchResults(data.data || []);
            setShowPreview(true);
          })
          .catch(() => setSearchResults([]));
      }, 300);

      return () => clearTimeout(timer);
    } else {
      setSearchResults([]);
      setShowPreview(false);
    }
  }, [searchInput]);

  const buildQuery = (overrides: Partial<{ search: string | null; sort: string; period: string }> = {}) => {
    const nextSearch = overrides.search !== undefined ? overrides.search : searchInput.trim() || null;
    const nextSort = overrides.sort ?? filterSort;
    const nextPeriod = overrides.period ?? filterPeriod;

    const query: Record<string, string> = {};
    if (nextSearch) query.search = nextSearch;
    if (activeTag) query.tag = activeTag;
    if (nextSort && nextSort !== 'latest') query.sort = nextSort;
    if (nextPeriod && nextPeriod !== 'all') query.period = nextPeriod;
    return query;
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    router.get('/', buildQuery(), { preserveScroll: true });
    setShowPreview(false);
    setSearchDialogOpen(false);
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearchResults([]);
    setShowPreview(false);
    router.get('/', buildQuery({ search: null }), { preserveScroll: true });
  };

  const handleFilterChange = (newSort: string) => {
    setFilterSort(newSort);
    router.get('/', buildQuery({ sort: newSort }), { preserveScroll: true });
    setSearchDialogOpen(false);
  };

  const handlePeriodChange = (newPeriod: string) => {
    setFilterPeriod(newPeriod);
    router.get('/', buildQuery({ period: newPeriod }), { preserveScroll: true });
    setSearchDialogOpen(false);
  };

  const hasActiveMobileFilter =
    Boolean(search) || (Boolean(sort) && sort !== 'latest') || (Boolean(period) && period !== 'all');

  return (
    <WithSidebarLayout>
      <Head title="Semua Utas" />

      <main className="mx-auto w-full max-w-7xl flex-1 relative">
        <div className="space-y-3 pt-4 pb-2 lg:hidden">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-bold sm:text-xl">Utas</h1>
            <MobileFilterSheet
              open={searchDialogOpen}
              onOpenChange={setSearchDialogOpen}
              hasActiveFilter={hasActiveMobileFilter}
            >
              <SidebarWidgets
                searchInput={searchInput}
                setSearchInput={setSearchInput}
                showPreview={showPreview}
                searchResults={searchResults}
                handleSearch={handleSearch}
                clearSearch={clearSearch}
                filterSort={filterSort}
                handleFilterChange={handleFilterChange}
                filterPeriod={filterPeriod}
                handlePeriodChange={handlePeriodChange}
                tags={tags}
                activeTag={activeTag}
                sort={sort}
                period={period}
                showTags={false}
                showExtras={false}
                variant="plain"
                onResultClick={() => setSearchDialogOpen(false)}
              />
            </MobileFilterSheet>
          </div>

          {search && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="truncate">
                Hasil untuk <strong className="text-foreground">"{search}"</strong>
              </span>
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground hover:bg-muted/80"
              >
                <X className="size-3" />
                Hapus
              </button>
            </div>
          )}

          {tags.length > 0 && (
            <div
              aria-label="Filter tag"
              className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <Link
                href={(() => {
                  const p = new URLSearchParams();
                  if (sort && sort !== 'latest') p.set('sort', sort);
                  if (period && period !== 'all') p.set('period', period);
                  if (search) p.set('search', search);
                  const qs = p.toString();
                  return qs ? `/?${qs}` : '/';
                })()}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  !activeTag
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-muted/60 text-muted-foreground border-border hover:bg-muted hover:text-foreground',
                )}
              >
                Semua
              </Link>
              {tags.map((tag) => {
                const params = new URLSearchParams();
                if (activeTag !== tag.slug) params.set('tag', tag.slug);
                if (sort && sort !== 'latest') params.set('sort', sort);
                if (period && period !== 'all') params.set('period', period);
                if (search) params.set('search', search);
                const queryString = params.toString();
                const href = queryString ? `/?${queryString}` : '/';

                return (
                  <Link
                    key={tag.id}
                    href={href}
                    className={cn(
                      'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      activeTag === tag.slug
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-muted/60 text-muted-foreground border-border hover:bg-muted hover:text-foreground',
                    )}
                  >
                    #{tag.name}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-2 pb-12">
          {/* Main Content Area */}
          <div className="lg:col-span-8 min-w-0">
          <section aria-label="Daftar utas" className="pb-10 pt-2">
            {allThreads.length === 0 ? (
              <div className="border-border border rounded-xl p-12 sm:p-16 text-center">
                <p className="text-sm font-medium text-muted-foreground">
                  Belum ada utas.
                </p>
                <p className="text-muted-foreground mx-auto mt-2 max-w-sm text-sm">
                  Jadilah yang pertama membuka topik baru.
                </p>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-border border-t border-border">
                  {allThreads.map((thread: Thread) => (
                    <ThreadRow key={thread.id} thread={thread} searchQuery={search} />
                  ))}
                </ul>
                
                {/* Infinite scroll sentinel */}
                {hasMore && (
                  <div id="scroll-sentinel" className="py-8 text-center">
                    {isLoadingMore ? (
                      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <div className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        <span>Memuat utas...</span>
                      </div>
                    ) : (
                      <div className="h-4" />
                    )}
                  </div>
                )}
              </>
            )}
          </section>
          </div>

          {/* Right Sidebar */}
          <aside className="hidden lg:block lg:col-span-4">
            <div className="sticky top-20 pt-2">
                <SidebarWidgets
                    searchInput={searchInput}
                    setSearchInput={setSearchInput}
                    showPreview={showPreview}
                    searchResults={searchResults}
                    handleSearch={handleSearch}
                    clearSearch={clearSearch}
                    filterSort={filterSort}
                    handleFilterChange={handleFilterChange}
                    filterPeriod={filterPeriod}
                    handlePeriodChange={handlePeriodChange}
                    tags={tags}
                    activeTag={activeTag}
                    sort={sort}
                    period={period}
                    trendingThreads={trendingThreads}
                />
            </div>
          </aside>
        </div>
        
        {/* Scroll to top bubble */}
        {showScrollTop && (
          <button
            onClick={scrollToTop}
            className="fixed bottom-5 right-4 z-50 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:scale-105 active:scale-95 sm:bottom-8 sm:right-8 sm:size-12"
            aria-label="Kembali ke atas"
          >
            <svg
              className="size-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 10l7-7m0 0l7 7m-7-7v18"
              />
            </svg>
          </button>
        )}
      </main>
    </WithSidebarLayout>
  );
}
