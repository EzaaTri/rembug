import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Eye, Lock, MessageSquare, Pin, Share2, ThumbsUp, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { ImageLightbox } from '@/components/ui/image-lightbox';
import { cn } from '@/lib/utils';
import { useInitials } from '@/hooks/use-initials';

type Thread = {
  id: number;
  title: string;
  slug: string;
  body: string;
  image_url: string | null;
  is_pinned: boolean;
  is_locked: boolean;
  views_count: number;
  comments_count: number;
  votes_count: number;
  last_activity_at: string | null;
  created_at: string;
  user: {
    id: number;
    name: string;
    username: string | null;
    avatar: string | null;
  };
  tags?: { id: number; name: string; slug: string }[];
};

type Props = {
  thread: Thread;
  formatDate: (value: string) => string;
  relativeTime: (value: string) => string;
};

export function ThreadMeta({ thread, formatDate, relativeTime }: Props) {
  const getInitials = useInitials();
  const { auth } = usePage<{ auth: { user: { id: number } | null } }>().props;
  const isAuthor = auth?.user?.id === thread.user.id;
  const avatarTone =
    'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300';
  const initials = getInitials(thread.user.name);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const handleDelete = () => {
    if (confirm('Yakin ingin menghapus postingan ini? Tindakan ini tidak bisa dibatalkan.')) {
      router.delete(`/threads/${thread.slug}`);
    }
  };

  return (
    <div className="mb-8">
      <div className="mb-4 flex items-center gap-2 text-sm">
        <Link
          href="/"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          Semua diskusi
        </Link>
      </div>

      <div className="mb-6">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {thread.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {thread.is_pinned && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs font-medium">
                  <Pin className="size-3" />
                  Disematkan
                </span>
              )}
              {thread.is_locked && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs font-medium">
                  <Lock className="size-3" />
                  Dikunci
                </span>
              )}
              {thread.tags && thread.tags.length > 0 && (
                <>
                  {thread.tags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/?tag=${tag.slug}`}
                      className="rounded-full px-3 py-1 text-xs font-medium border bg-muted text-muted-foreground border-border hover:bg-muted/80 transition-colors"
                    >
                      #{tag.name}
                    </Link>
                  ))}
                </>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            {isAuthor && (
              <>
                <Link href={`/threads/${thread.slug}/edit`}>
                  <Button variant="outline" size="sm">
                    <Edit className="size-4" />
                    Edit
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={handleDelete}>
                  <Trash2 className="size-4" />
                  Hapus
                </Button>
              </>
            )}
            <Button variant="outline" size="sm">
              <Share2 className="size-4" />
              Bagikan
            </Button>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-4">
          <div className="flex items-center gap-3">
            {thread.user.avatar ? (
              <Avatar className="size-10">
                <AvatarImage src={thread.user.avatar} alt="" />
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            ) : (
              <span
                className={cn(
                  'flex size-10 items-center justify-center rounded-full font-semibold ring-1 ring-inset ring-black/5 dark:ring-white/10',
                  avatarTone,
                )}
              >
                {initials}
              </span>
            )}
            <div>
              <div className="font-medium">
                {thread.user.username || thread.user.name}
              </div>
              <time
                className="text-muted-foreground text-sm"
                dateTime={thread.created_at}
                title={formatDate(thread.created_at)}
              >
                {relativeTime(thread.created_at)}
              </time>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-sm">
              <Eye className="text-muted-foreground size-4" />
              <span>{thread.views_count.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex items-center gap-1.5 text-sm">
              <MessageSquare className="text-muted-foreground size-4" />
              <span>{thread.comments_count.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex items-center gap-1.5 text-sm">
              <ThumbsUp className="text-muted-foreground size-4" />
              <span>{thread.votes_count.toLocaleString('id-ID')}</span>
            </div>
          </div>
        </div>
      </div>

      <Card className="border-border p-6">
        <div
          className="text-foreground/90 whitespace-pre-wrap leading-relaxed"
          dangerouslySetInnerHTML={{ __html: thread.body }}
        />

        {thread.image_url && (
          <div className="mt-5">
            <img
              src={thread.image_url}
              alt=""
              onClick={() => setLightboxOpen(true)}
              className="max-h-56 w-full cursor-zoom-in rounded-lg object-cover border border-border/50 transition-opacity hover:opacity-95"
              loading="lazy"
            />
            <ImageLightbox
              src={thread.image_url}
              open={lightboxOpen}
              onClose={() => setLightboxOpen(false)}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
