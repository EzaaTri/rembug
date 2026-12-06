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
  tags: { id: string; name: string; slug: string; threads_count?: number }[];
  activeTag: string | null;
  sort: string | null;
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
  tags,
  activeTag,
  sort,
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
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { val: 'latest', label: 'Terbaru' },
              { val: 'popular', label: 'Populer' },
              { val: 'most_commented', label: 'Teramai' },
              { val: 'oldest', label: 'Terlama' },
            ].map(({ val, label }) => (
              <button
                key={val}
                type="button"
                onClick={() => handleFilterChange(val)}
                className={cn(
                  'px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors text-center',
                  filterSort === val ? 'bg-primary text-primary-foreground' : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleFilterChange('pinned')}
              className={cn(
                'col-span-2 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors text-center',
                filterSort === 'pinned' ? 'bg-primary text-primary-foreground' : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              Disematkan
            </button>
          </div>
        </div>
      </div>

      {/* Tags */}
      {showTags && tags.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Topik</h2>
            {activeTag && (
              <Link
                href={sort && sort !== 'latest' ? `/?sort=${sort}` : '/'}
                className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-4"
              >
                Reset
              </Link>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Link
                key={tag.id}
                href={activeTag === tag.slug ? `/?${sort && sort !== 'latest' ? `sort=${sort}` : ''}` : `/?tag=${tag.slug}${sort && sort !== 'latest' ? `&sort=${sort}` : ''}`}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors border',
                  activeTag === tag.slug
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground',
                )}
              >
                <span>#{tag.name}</span>
                {tag.threads_count !== undefined && tag.threads_count > 0 && (
                  <span className={cn('text-[10px] tabular-nums', activeTag === tag.slug ? 'opacity-80' : 'text-muted-foreground/70')}>
                    {tag.threads_count}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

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
