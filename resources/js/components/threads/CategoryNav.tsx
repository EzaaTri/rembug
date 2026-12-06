import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type Category = {
  id: string;
  name: string;
  slug: string;
  threads_count: number;
};

type Props = {
  categories: Category[];
  activeCategory: string | null;
  total: number;
  variant: 'chips' | 'list';
};

// Nama tampilan kategori (hanya di UI, data backend tidak diubah).
function categoryDisplayName(name: string): string {
  return name === 'Pengumuman' ? 'Postingan' : name;
}

export function CategoryNav({
  categories,
  activeCategory,
  total,
  variant,
}: Props) {
  const items = [
    { id: 0, name: 'Semua', slug: '', threads_count: total },
    ...categories,
  ];

  if (variant === 'chips') {
    return (
      <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1.5 sm:-mx-8 sm:px-8 lg:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((category) => {
          const active = category.slug === (activeCategory ?? '');
          const href = category.slug ? `/?category=${category.slug}` : '/';

          return (
            <Link
              key={category.id}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'shrink-0 rounded-full border px-3 py-2 text-sm whitespace-nowrap transition-colors sm:py-1.5',
                active
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
              )}
            >
              {categoryDisplayName(category.name)}
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <ul className="space-y-0.5">
      {items.map((category) => {
        const active = category.slug === (activeCategory ?? '');
        const href = category.slug ? `/?category=${category.slug}` : '/';

        return (
          <li key={category.id}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-baseline justify-between gap-3 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                active
                  ? 'bg-muted text-foreground font-medium'
                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )}
            >
              <span className="truncate">{categoryDisplayName(category.name)}</span>
              <span className="text-muted-foreground text-xs tabular-nums">
                {category.threads_count}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Breadcrumb({
  activeCategory,
  categories,
  threadCategory,
}: {
  activeCategory: string | null;
  categories: Category[];
  threadCategory?: { id: string; name: string; slug: string };
}) {
  return (
    <div className="mb-4 flex items-center gap-2 text-sm">
      <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
        Semua diskusi
      </Link>
      <ChevronRight className="text-muted-foreground size-3" />
      {threadCategory ? (
        <Link
          href={`/?category=${threadCategory.slug}`}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          {threadCategory.name}
        </Link>
      ) : (
        <span className="text-muted-foreground">
          {categories.find((c) => c.slug === activeCategory)?.name ??
            (activeCategory ? 'Kategori' : 'Semua diskusi')}
        </span>
      )}
    </div>
  );
}
