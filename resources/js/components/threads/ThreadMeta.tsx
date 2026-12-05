import { useState, useEffect, useRef } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Eye, Lock, Pin, Share2, Edit, Trash2, Heart, Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { ImageLightbox } from '@/components/ui/image-lightbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { useInitials } from '@/hooks/use-initials';

type Thread = {
  id: number;
  title: string;
  slug: string;
  body: string;
  image_url: string | null;
  images?: { id: number; image_url: string }[];
  is_pinned: boolean;
  is_locked: boolean;
  likes_count: number;
  comments_count: number;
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
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Add ids to headings so TableOfContents can link to them
  useEffect(() => {
    const headings = bodyRef.current?.querySelectorAll('h1, h2, h3, h4, h5, h6');
    if (!headings) return;
    const seen = new Map<string, number>();
    headings.forEach((el, index) => {
      const tagName = el.tagName.toLowerCase();
      const baseId = slugify(el.textContent || '') || `heading-${index}`;
      const count = seen.get(baseId) || 0;
      seen.set(baseId, count + 1);
      const id = count > 0 ? `${baseId}-${count}` : baseId;
      el.setAttribute('id', id);
    });
  }, [thread.body]);

  const handleDelete = () => {
    router.delete(`/threads/${thread.slug}`, {
      onSuccess: () => {
        toast({
          title: 'Berhasil!',
          description: 'Postingan berhasil dihapus.',
          variant: 'success',
        });
      },
      onError: () => {
        toast({
          title: 'Gagal',
          description: 'Tidak dapat menghapus postingan.',
          variant: 'destructive',
        });
      },
    });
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
                <Button variant="outline" size="sm" onClick={() => setDeleteDialogOpen(true)}>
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

        <ConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title="Hapus Postingan"
          description="Apakah Anda yakin ingin menghapus postingan ini? Tindakan ini tidak bisa dibatalkan."
          confirmText="Hapus"
          onConfirm={handleDelete}
        />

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

          <div className="flex items-center gap-2 shrink-0">
            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 text-xs text-destructive"
            >
              <Heart className="size-4 fill-current" />
              <span className="ml-1">{thread.likes_count}</span>
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent h-9 rounded-md px-3 text-xs text-muted-foreground hover:text-foreground"
            >
              <Bookmark className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <Card className="border-border p-6">
        <div
          ref={bodyRef}
          className="text-foreground/90 whitespace-pre-wrap leading-relaxed"
          dangerouslySetInnerHTML={{ __html: thread.body }}
        />

        {thread.images && thread.images.length > 0 ? (
          <div className="mt-5 max-w-xl mx-auto w-full">
            {thread.images.length === 1 ? (
              <div
                className="cursor-zoom-in relative aspect-4/3 bg-muted max-w-md"
                onClick={() => {
                  setLightboxSrc(thread.images![0].image_url);
                  setLightboxIndex(0);
                  setLightboxOpen(true);
                }}
              >
                <img
                  src={thread.images[0].image_url}
                  alt=""
                  className="h-full w-full object-cover transition-opacity hover:opacity-95"
                  loading="lazy"
                />
              </div>
            ) : thread.images.length === 2 ? (
              <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-xl border border-border/50">
                {thread.images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="cursor-zoom-in relative aspect-4/3 bg-muted"
                    onClick={() => {
                      setLightboxSrc(img.image_url);
                      setLightboxIndex(idx);
                      setLightboxOpen(true);
                    }}
                  >
                    <img
                      src={img.image_url}
                      alt=""
                      className="h-full w-full object-cover transition-opacity hover:opacity-95"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            ) : thread.images.length === 3 ? (
              <div className="grid grid-cols-3 gap-1 overflow-hidden rounded-xl border border-border/50">
                {thread.images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="cursor-zoom-in relative aspect-4/3 bg-muted"
                    onClick={() => {
                      setLightboxSrc(img.image_url);
                      setLightboxIndex(idx);
                      setLightboxOpen(true);
                    }}
                  >
                    <img
                      src={img.image_url}
                      alt=""
                      className="h-full w-full object-cover transition-opacity hover:opacity-95"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-xl border border-border/50">
                {thread.images.slice(0, 4).map((img, idx) => (
                  <div
                    key={img.id}
                    className="cursor-zoom-in relative aspect-4/3 bg-muted"
                    onClick={() => {
                      setLightboxSrc(img.image_url);
                      setLightboxIndex(idx);
                      setLightboxOpen(true);
                    }}
                  >
                    <img
                      src={img.image_url}
                      alt=""
                      className="h-full w-full object-cover transition-opacity hover:opacity-95"
                      loading="lazy"
                    />
                    {idx === 3 && thread.images!.length > 4 && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-base font-bold text-white backdrop-blur-xs">
                        +{thread.images!.length - 4}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            <ImageLightbox
              srcs={thread.images.map(i => i.image_url)}
              currentIndex={lightboxIndex}
              src={lightboxSrc || thread.images[0]?.image_url}
              open={lightboxOpen}
              onClose={() => setLightboxOpen(false)}
              onIndexChange={(i) => setLightboxIndex(i)}
            />
          </div>
        ) : thread.image_url ? (
          <div className="mt-5 max-w-xl mx-auto w-full">
            <img
              src={thread.image_url}
              alt=""
              onClick={() => {
                setLightboxSrc(thread.image_url);
                setLightboxIndex(0);
                setLightboxOpen(true);
              }}
              className="max-h-[380px] w-full cursor-zoom-in rounded-xl object-cover border border-border/50 transition-opacity hover:opacity-95"
              loading="lazy"
            />
            <ImageLightbox
              srcs={[thread.image_url]}
              currentIndex={0}
              src={thread.image_url}
              open={lightboxOpen}
              onClose={() => setLightboxOpen(false)}
            />
          </div>
        ) : null}
      </Card>
    </div>
  );
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
