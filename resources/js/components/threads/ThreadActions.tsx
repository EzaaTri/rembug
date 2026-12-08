import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePage } from '@inertiajs/react';
import { Heart, Heart as HeartFilled, Bookmark, Bookmark as BookmarkFilled, Flag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ReportDialog } from './ReportDialog';

type Props = {
  threadSlug: string;
  threadTitle: string;
  isLiked: boolean;
  likesCount: number;
  isBookmarked: boolean;
};

export function ThreadActions({ threadSlug, threadTitle, isLiked: initialIsLiked, likesCount: initialLikesCount, isBookmarked: initialIsBookmarked }: Props) {
  const { auth, csrf_token } = usePage<{ auth: { user: { id: string } | null }; csrf_token: string }>().props;
  const csrfToken = csrf_token;

  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [isBookmarked, setIsBookmarked] = useState(initialIsBookmarked);
  const [isReportOpen, setIsReportOpen] = useState(false);

  useEffect(() => {
    setLikesCount(initialLikesCount);
  }, [initialLikesCount]);

  useEffect(() => {
    setIsLiked(initialIsLiked);
  }, [initialIsLiked]);

  useEffect(() => {
    setIsBookmarked(initialIsBookmarked);
  }, [initialIsBookmarked]);

  const [liking, setLiking] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);

  const toggleLike = async () => {
    if (!auth?.user || !csrfToken) return;
    setLiking(true);
    try {
      const method = isLiked ? 'DELETE' : 'POST';
      const res = await fetch(`/threads/${threadSlug}/like`, {
        method,
        headers: {
          'X-CSRF-TOKEN': csrfToken,
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setIsLiked(data.liked);
      setLikesCount(data.likes_count);
    } catch (e) {
      console.error('Like error', e);
    } finally {
      setLiking(false);
    }
  };

  const toggleBookmark = async () => {
    if (!auth?.user || !csrfToken) return;
    setBookmarking(true);
    try {
      const method = isBookmarked ? 'DELETE' : 'POST';
      const res = await fetch(`/threads/${threadSlug}/bookmark`, {
        method,
        headers: {
          'X-CSRF-TOKEN': csrfToken,
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setIsBookmarked(!isBookmarked);
    } catch (e) {
      console.error('Bookmark error', e);
    } finally {
      setBookmarking(false);
    }
  };

  if (!auth?.user) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      <Button
        variant="ghost"
        size="sm"
        onClick={toggleLike}
        disabled={liking}
        aria-label={isLiked ? 'Batal sukai utas' : 'Sukai utas'}
        className={cn(
          'text-xs',
          isLiked ? 'text-destructive' : 'text-muted-foreground hover:text-destructive'
        )}
      >
        {isLiked ? <HeartFilled className="size-4 fill-current" /> : <Heart className="size-4" />}
        <span className="ml-1">{likesCount}</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={toggleBookmark}
        disabled={bookmarking}
        aria-label={isBookmarked ? 'Hapus dari tersimpan' : 'Simpan utas'}
        className="text-xs text-muted-foreground hover:text-foreground"
      >
        {isBookmarked ? <BookmarkFilled className="size-4 fill-current" /> : <Bookmark className="size-4" />}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsReportOpen(true)}
        aria-label="Laporkan utas"
        className="text-xs text-muted-foreground hover:text-destructive"
        title="Laporkan"
      >
        <Flag className="size-4" />
      </Button>

      <ReportDialog 
        open={isReportOpen} 
        onOpenChange={setIsReportOpen} 
        threadSlug={threadSlug} 
        title={threadTitle} 
      />
    </div>
  );
}
