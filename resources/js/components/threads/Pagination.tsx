import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Props = {
  currentPage: number;
  lastPage: number;
  prevPageUrl: string | null;
  nextPageUrl: string | null;
};

export function Pagination({
  currentPage,
  lastPage,
  prevPageUrl,
  nextPageUrl,
}: Props) {
  if (lastPage <= 1) return null;

  return (
    <nav aria-label="Navigasi halaman" className="border-border mt-10 flex items-center justify-between gap-4 border-t pt-7">
      {prevPageUrl ? (
        <Button asChild variant="outline" size="sm">
          <Link href={prevPageUrl} preserveScroll>
            <ArrowLeft className="size-4" aria-hidden />
            Sebelumnya
          </Link>
        </Button>
      ) : (
        <Button variant="outline" size="sm" disabled>
          <ArrowLeft className="size-4" aria-hidden />
          Sebelumnya
        </Button>
      )}

      <span className="text-muted-foreground text-xs tabular-nums">
        Halaman {currentPage} dari {lastPage}
      </span>

      {nextPageUrl ? (
        <Button asChild variant="outline" size="sm">
          <Link href={nextPageUrl} preserveScroll>
            Berikutnya
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      ) : (
        <Button variant="outline" size="sm" disabled>
          Berikutnya
          <ArrowRight className="size-4" aria-hidden />
        </Button>
      )}
    </nav>
  );
}
