import { useState, useEffect, useRef } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Eye, Lock, MessageSquare, Pin, ThumbsUp, Edit, Trash2, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { ImageLightbox } from '@/components/ui/image-lightbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { profileUrl } from '@/lib/profile-url';
import { useInitials } from '@/hooks/use-initials';

type Thread = {
  id: string;
  title: string;
  slug: string;
  body: string;
  image_url: string | null;
  images?: { id: string; image_url: string }[];
  is_pinned: boolean;
  is_locked: boolean;
  views_count: number;
  comments_count: number;
  votes_count: number;
  last_activity_at: string | null;
  created_at: string;
  user: {
    id: string;
    name: string;
    username: string;
    avatar: string | null;
  };
  tags?: { id: string; name: string; slug: string }[];
};

type Props = {
  thread: Thread;
  formatDate: (value: string) => string;
  relativeTime: (value: string) => string;
};

export function ThreadMeta({ thread, formatDate, relativeTime }: Props) {
  const getInitials = useInitials();
  const { auth } = usePage<{ auth: { user: { id: string } | null } }>().props;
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

  // Tambahkan id heading untuk daftar isi & ubah @username di teks menjadi link profil
  useEffect(() => {
    const container = bodyRef.current;
    if (!container) return;

    const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
    const seen = new Map<string, number>();
    headings.forEach((el, index) => {
      const baseId = slugify(el.textContent || '') || `heading-${index}`;
      const count = seen.get(baseId) || 0;
      seen.set(baseId, count + 1);
      const id = count > 0 ? `${baseId}-${count}` : baseId;
      el.setAttribute('id', id);
    });

    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    let currentNode = walker.nextNode();
    while (currentNode) {
      const parentTag = currentNode.parentElement?.tagName;
      if (
        parentTag &&
        !['A', 'CODE', 'PRE', 'SCRIPT', 'STYLE'].includes(parentTag) &&
        currentNode.nodeValue &&
        /(?:^|\s)@[a-zA-Z0-9_.-]{2,30}/.test(currentNode.nodeValue)
      ) {
        textNodes.push(currentNode as Text);
      }
      currentNode = walker.nextNode();
    }

    textNodes.forEach((node) => {
      const text = node.nodeValue ?? '';
      const regex = /(^|\s)(@[a-zA-Z0-9_.-]{2,30})/g;
      const frag = document.createDocumentFragment();
      let lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = regex.exec(text)) !== null) {
        const leadingSpace = match[1];
        const mentionText = match[2];
        const username = mentionText.slice(1);
        const matchStart = match.index + leadingSpace.length;

        if (matchStart > lastIndex) {
          frag.appendChild(document.createTextNode(text.slice(lastIndex, matchStart)));
        }

        const anchor = document.createElement('a');
        anchor.href = `/u/${username}`;
        anchor.dataset.mention = username;
        anchor.className = 'text-primary font-medium hover:underline underline-offset-2';
        anchor.textContent = mentionText;
        frag.appendChild(anchor);

        lastIndex = matchStart + mentionText.length;
      }

      if (lastIndex < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex)));
      }

      node.parentNode?.replaceChild(frag, node);
    });

    const handleMentionClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest('a[data-mention]') as HTMLAnchorElement | null;
      if (!anchor) return;
      e.preventDefault();
      router.visit(anchor.getAttribute('href') || '/');
    };

    container.addEventListener('click', handleMentionClick);
    return () => container.removeEventListener('click', handleMentionClick);
  }, [thread.body]);

  const handleDelete = () => {
    router.delete(`/threads/${thread.slug}`, {
      onSuccess: () => {
        toast({
          title: 'Berhasil!',
          description: 'Utas berhasil dihapus.',
          variant: 'success',
        });
      },
      onError: () => {
        toast({
          title: 'Gagal',
          description: 'Tidak dapat menghapus utas.',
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
          Semua utas
        </Link>
      </div>

      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-semibold tracking-tight sm:text-3xl">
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

          {isAuthor && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label="Opsi utas"
                >
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href={`/threads/${thread.slug}/edit`} className="flex items-center gap-2 cursor-pointer">
                    <Edit className="size-4" />
                    Edit
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setDeleteDialogOpen(true)}
                  className="text-destructive focus:text-destructive flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="size-4" />
                  Hapus
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <ConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title="Hapus Utas"
          description="Apakah Anda yakin ingin menghapus utas ini? Tindakan ini tidak bisa dibatalkan."
          confirmText="Hapus"
          onConfirm={handleDelete}
        />

        <div className="mt-6 flex items-center gap-4">
          <div className="flex items-center gap-3">
            {thread.user.avatar ? (
              <Avatar className="size-10">
                <AvatarImage src={thread.user.avatar} alt={thread.user.name} className="object-cover" />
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
            <div className="flex min-w-0 flex-col">
              <Link
                href={profileUrl(thread.user)}
                className="truncate font-medium hover:underline underline-offset-4"
              >
                {thread.user.username || thread.user.name}
              </Link>
              <time
                className="text-muted-foreground text-xs sm:text-sm"
                dateTime={thread.created_at}
                title={formatDate(thread.created_at)}
              >
                {relativeTime(thread.created_at)}
              </time>
            </div>
          </div>
        </div>
      </div>

      <Card className="border-border p-4 sm:p-6">
        <div
          ref={bodyRef}
          className="text-foreground/90 break-words overflow-x-auto whitespace-pre-wrap text-sm sm:text-base leading-relaxed"
          dangerouslySetInnerHTML={{ __html: thread.body }}
        />

        {thread.images && thread.images.length > 0 ? (
          <div className="mt-5 max-w-xl mx-auto w-full">
            {thread.images.length === 1 ? (
              <div
                className="cursor-zoom-in relative aspect-4/3 overflow-hidden rounded-xl border border-border/50 bg-muted max-w-md"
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
                  decoding="async"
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
                  decoding="async"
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
                  decoding="async"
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
                  decoding="async"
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
                  decoding="async"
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
