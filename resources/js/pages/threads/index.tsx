import { Input } from '@/components/ui/input';
import { Head, Link, router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { ThreadRow } from '@/components/threads/ThreadRow';
import { Pagination } from '@/components/threads/Pagination';
import { useState, FormEvent, useEffect } from 'react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { cn } from '@/lib/utils';

type Thread = {
  id: number;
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
  images?: { id: number; image_url: string; sort_order: number }[];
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
  sort: string | null;
};

export default function Index({ threads, tags, activeTag, search, sort }: Props) {
  const [searchInput, setSearchInput] = useState(search || '');
  const [searchResults, setSearchResults] = useState<Thread[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [filterSort, setFilterSort] = useState<string>(sort || 'latest');
  const [showScrollTop, setShowScrollTop] = useState(false);
  
  // Infinite scroll state
  const [allThreads, setAllThreads] = useState<Thread[]>(threads.data);
  const [currentPage, setCurrentPage] = useState(threads.current_page);
  const [hasMore, setHasMore] = useState(threads.next_page_url !== null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Reset threads when props change (new filter/search)
  useEffect(() => {
    setAllThreads(threads.data);
    setCurrentPage(threads.current_page);
    setHasMore(threads.next_page_url !== null);
  }, [threads]);

  // Scroll to top listener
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

  // Load more threads for infinite scroll
  const loadMoreThreads = async () => {
    if (isLoadingMore || !hasMore) return;

    setIsLoadingMore(true);
    const nextPage = currentPage + 1;
    const params = new URLSearchParams();
    params.set('page', nextPage.toString());
    if (activeTag) params.set('tag', activeTag);
    if (search) params.set('search', search);
    if (filterSort) params.set('sort', filterSort);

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

  // Intersection Observer for infinite scroll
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
  }, [hasMore, isLoadingMore, currentPage, activeTag, search, filterSort]);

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

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const query: Record<string, string | null> = {
      search: searchInput.trim() || null,
      tag: activeTag,
      sort: filterSort,
    };
    router.get('/', query, { preserveScroll: true });
    setShowPreview(false);
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearchResults([]);
    setShowPreview(false);
    const query: Record<string, string | null> = {
      tag: activeTag,
      sort: filterSort,
    };
    router.get('/', query, { preserveScroll: true });
  };

  const handleFilterChange = (newSort: string) => {
    setFilterSort(newSort);
    const query: Record<string, string | null> = {
      search: searchInput.trim() || null,
      tag: activeTag,
      sort: newSort,
    };
    router.get('/', query, { preserveScroll: true });
  };

  return (
    <WithSidebarLayout>
      <Head title="Semua Postingan" />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-10 pb-12">
          {/* Main Content Area */}
          <div className="lg:col-span-8 min-w-0">
          <section aria-label="Daftar postingan" className="pb-10 pt-2">
            {allThreads.length === 0 ? (
              <div className="border-border border rounded-xl p-12 sm:p-16 text-center">
                <p className="text-sm font-medium text-muted-foreground">
                  Belum ada postingan.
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
                        <span>Memuat postingan...</span>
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
            <div className="sticky top-20 space-y-6">
            {/* Search & Filter Widget */}
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-xs">
              <h2 className="font-semibold text-sm mb-4">Cari & Filter</h2>

              {/* Search Input */}
              <form onSubmit={handleSearch} className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Cari postingan..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="pl-10 pr-10 w-full text-sm"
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

              {/* Search Preview */}
              {showPreview && searchResults.length > 0 && (
                <div className="mb-4 border-t border-border/50 pt-4 max-h-96 overflow-y-auto space-y-2">
                  <p className="text-xs text-muted-foreground font-medium mb-2">
                    Hasil Pencarian ({searchResults.length})
                  </p>
                  {searchResults.map((thread) => (
                    <Link
                      key={thread.id}
                      href={`/threads/${thread.slug}`}
                      className="block p-2 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <p className="text-xs font-medium text-foreground group-hover:text-primary line-clamp-2">
                        {thread.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                        {thread.user.name}
                      </p>
                    </Link>
                  ))}
                </div>
              )}

              {/* Sort Filter */}
              <div className="border-t border-border/50 pt-4">
                <p className="text-xs font-medium text-foreground mb-2">Urutkan</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleFilterChange('latest')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-center',
                      filterSort === 'latest'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    )}
                  >
                    Terbaru
                  </button>
                  <button
                    onClick={() => handleFilterChange('popular')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-center',
                      filterSort === 'popular'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    )}
                  >
                    Populer
                  </button>
                  <button
                    onClick={() => handleFilterChange('most_commented')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-center',
                      filterSort === 'most_commented'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    )}
                  >
                    Komentar Terbanyak
                  </button>
                  <button
                    onClick={() => handleFilterChange('oldest')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-center',
                      filterSort === 'oldest'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    )}
                  >
                    Terlama
                  </button>
                  <button
                    onClick={() => handleFilterChange('pinned')}
                    className={cn(
                      'col-span-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-center',
                      filterSort === 'pinned'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    )}
                  >
                    Disematkan (Pinned)
                  </button>
                </div>
              </div>
            </div>

            {/* Tag Filter Widget */}
            {tags.length > 0 && (
              <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-xs">
                <h2 className="font-semibold text-sm mb-3">Tag</h2>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={
                        activeTag === tag.slug
                          ? `/${sort && sort !== 'latest' ? `?sort=${sort}` : ''}`
                          : `/?tag=${tag.slug}${sort && sort !== 'latest' ? `&sort=${sort}` : ''}`
                      }
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors border',
                        activeTag === tag.slug
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-muted/60 text-muted-foreground border-border hover:bg-muted hover:text-foreground'
                      )}
                    >
                      #{tag.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            </div>
          </aside>
        </div>

        {/* Scroll to top bubble */}
        {showScrollTop && (
          <button
            onClick={scrollToTop}
            className="fixed bottom-8 right-8 z-50 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:scale-105 active:scale-95"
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
