import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { Heart, MessageSquare, Search, X } from 'lucide-react';
import { FormEvent } from 'react';

type Thread = {
  id: string;
  title: string;
  slug: string;
  user: { name: string };
};

export type TrendingThread = {
  id: string;
  title: string;
  slug: string;
  comments_count: number;
  likes_count: number;
  user: { id: string; name: string; username: string } | null;
};

type Props = {
  searchInput: string;
  setSearchInput: (val: string) => void;
  showPreview: boolean;
  searchResults: Thread[];
  handleSearch: (e: FormEvent) => void;
  clearSearch: () => void;
  filterSort: string;
  handleFilterChange: (sort: string) => void;
  filterPeriod?: string;
  handlePeriodChange?: (period: string) => void;
  tags: { id: string; name: string; slug: string; threads_count?: number }[];
  activeTag: string | null;
  sort: string | null;
  period?: string | null;
  trendingThreads?: TrendingThread[];
  showTags?: boolean;
  showExtras?: boolean;
  variant?: 'card' | 'plain';
  onResultClick?: () => void;
};

export function SidebarWidgets({
  searchInput,
  setSearchInput,
  showPreview,
  searchResults,
  handleSearch,
  clearSearch,
  filterSort,
  handleFilterChange,
  filterPeriod = 'all',
  handlePeriodChange,
  tags,
  activeTag,
  sort,
  period,
  trendingThreads = [],
  showTags = true,
  showExtras = true,
  variant = 'card',
  onResultClick,
}: Props) {
  return (
    <div className="space-y-5">
      {/* Search & Sort */}
      <div
        className={cn(
          variant === 'card' && 'rounded-xl border border-border bg-card p-4',
        )}
      >
        {variant === 'card' && <h2 className="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Cari & Urutkan</h2>}
        <form onSubmit={handleSearch} className="mb-3.5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Cari utas..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9 pr-9 w-full text-sm"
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

        {showPreview && searchResults.length > 0 && (
          <div className="mb-3.5 border-t border-border/60 pt-3 max-h-72 overflow-y-auto space-y-1">
            <p className="text-[11px] text-muted-foreground font-medium mb-1.5">Hasil Pencarian ({searchResults.length})</p>
            {searchResults.map((thread) => (
              <Link
                key={thread.id}
                href={`/threads/${thread.slug}`}
                onClick={onResultClick}
                className="block p-2 rounded-lg hover:bg-muted/60 transition-colors group"
              >
                <p className="text-xs font-medium text-foreground group-hover:underline underline-offset-4 line-clamp-2">{thread.title}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{thread.user.name}</p>
              </Link>
            ))}
          </div>
        )}

        <div className="border-t border-border/60 pt-3">
          <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Urutan</p>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { val: 'latest', label: 'Terbaru' },
              { val: 'most_commented', label: 'Teramai' },
              { val: 'oldest', label: 'Terlama' },
            ].map(({ val, label }) => (
              <button
                key={val}
                type="button"
                onClick={() => handleFilterChange(val)}
                className={cn(
                  'px-2 py-1.5 rounded-md text-xs font-medium transition-colors text-center',
                  filterSort === val ? 'bg-primary text-primary-foreground' : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {handlePeriodChange && (
          <div className="mt-3 border-t border-border/60 pt-3">
            <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Rentang Waktu</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { val: 'today', label: 'Hari Ini' },
                { val: 'week', label: 'Minggu Ini' },
                { val: 'month', label: 'Bulan Ini' },
                { val: 'year', label: 'Tahun Ini' },
              ].map(({ val, label }) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handlePeriodChange(filterPeriod === val ? 'all' : val)}
                  className={cn(
                    'px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors text-center',
                    filterPeriod === val
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handlePeriodChange('all')}
                className={cn(
                  'col-span-2 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors text-center',
                  filterPeriod === 'all'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                Semua Waktu
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Trending Discussions */}
      {showExtras && trendingThreads.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Utas Ramai</h2>
          </div>
          <div className="divide-y divide-border">
            {trendingThreads.map((item, idx) => (
              <Link
                key={item.id}
                href={`/threads/${item.slug}`}
                className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
              >
                <span className="mt-0.5 text-xs font-semibold tabular-nums text-muted-foreground/60">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-medium leading-snug text-foreground group-hover:underline underline-offset-4">
                    {item.title}
                  </p>
                  <div className="mt-1 flex items-center gap-2.5 text-[11px] text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="size-3" />
                      {item.likes_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="size-3" />
                      {item.comments_count}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
