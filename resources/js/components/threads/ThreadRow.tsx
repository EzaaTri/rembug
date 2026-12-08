import { Link } from '@inertiajs/react';
import { CheckCircle2, Lock, MessageSquare, Pin } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useInitials } from '@/hooks/use-initials';
import { ThreadActions } from './ThreadActions';

type Thread = {
  id: string;
  title: string;
  body: string;
  slug: string;
  is_pinned: boolean;
  is_locked: boolean;
  best_comment_id?: string | null;
  image_url: string | null;
  images?: { id: string; image_url: string }[];
  comments_count: number;
  votes_count: number;
  views_count: number;
  last_activity_at: string | null;
  likes_count: number;
  is_liked: boolean;
  is_bookmarked: boolean;
  user: { id: string; name: string; username: string; avatar: string | null };
  tags?: { id: string; name: string; slug: string }[];
};

type Props = {
  thread: Thread;
  searchQuery?: string | null;
};

// Warna avatar deterministik dari id user — lembut, tetap kontras di light & dark.
const AVATAR_TONES = [
  'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
  'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300',
];

function toneIndex(id: string, length: number): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash % length;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_match, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : _match;
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : _match;
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

function htmlToPlainText(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function renderPreviewBody(text: string, query?: string | null) {
  if (query?.trim()) {
    return renderHighlightedText(text, query);
  }

  const parts = text.split(/((?:^|\s)@[a-zA-Z0-9_.-]{2,30})/g);
  return parts.map((part, idx) => {
    const match = part.match(/^(\s*)(@[a-zA-Z0-9_.-]{2,30})$/);
    if (match) {
      return (
        <span key={idx}>
          {match[1]}
          <span className="text-primary font-medium">{match[2]}</span>
        </span>
      );
    }
    return part;
  });
}

function renderHighlightedText(text: string, query?: string | null) {
  const trimmed = query?.trim();
  if (!trimmed) return text;

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="bg-yellow-200 dark:bg-yellow-800 text-foreground rounded-sm px-0.5">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export function ThreadRow({ thread, searchQuery }: Props) {
  const getInitials = useInitials();
  const initials = getInitials(thread.user.name);
  const activity = timeAgo(thread.last_activity_at);
  const author = thread.user.username ?? thread.user.name;
  const avatarTone = AVATAR_TONES[toneIndex(thread.user.id, AVATAR_TONES.length)];
  const plainBody = htmlToPlainText(thread.body);

  return (
    <li>
      <div
        className={cn(
          'group flex flex-col min-w-0 py-4 sm:py-6 transition-colors hover:bg-muted/50 sm:rounded-xl sm:px-4',
          thread.is_pinned && 'bg-muted/25',
        )}
      >
        {/* Header: avatar, title, meta */}
        <Link href={`/threads/${thread.slug}`} className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
          {thread.user.avatar ? (
            <Avatar className="mt-0.5 size-9 shrink-0 ring-1 ring-inset ring-black/5 dark:ring-white/10 sm:mt-0">
              <AvatarImage src={thread.user.avatar} alt={thread.user.name} className="object-cover" />
              <AvatarFallback className={cn('text-xs font-semibold', avatarTone)}>{initials}</AvatarFallback>
            </Avatar>
          ) : (
            <span
              aria-hidden
              className={cn(
                'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1 ring-inset ring-black/5 dark:ring-white/10 sm:mt-0',
                avatarTone,
              )}
            >
              {initials}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 break-words text-[15px] leading-snug font-medium text-foreground group-hover:underline underline-offset-4">
              {renderHighlightedText(thread.title, searchQuery)}
            </h2>

            <div className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
              {thread.is_pinned && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground/80">
                  <Pin className="size-3" aria-hidden />
                  Disematkan
                </span>
              )}
              {thread.is_locked && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium">
                  <Lock className="size-3" aria-hidden />
                  Dikunci
                </span>
              )}
              {thread.best_comment_id && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="size-3" aria-hidden />
                  Terpecahkan
                </span>
              )}

              {(thread.is_pinned || thread.is_locked || Boolean(thread.best_comment_id)) && <span aria-hidden>·</span>}
              <span className="truncate font-medium text-foreground/75">
                {author}
              </span>

              {activity && (
                <>
                  <span aria-hidden>·</span>
                  <time
                    dateTime={thread.last_activity_at ?? undefined}
                    title={fullDate(thread.last_activity_at)}
                  >
                    {activity}
                  </time>
                </>
              )}
            </div>
          </div>
        </Link>

        {/* Body preview */}
        <Link href={`/threads/${thread.slug}`} className="mt-2.5 mb-3 min-w-0">
          <p className="line-clamp-3 break-words text-sm text-muted-foreground leading-relaxed">
            {renderPreviewBody(plainBody, searchQuery)}
          </p>
        </Link>

        {/* Image / Gallery */}
        {thread.images && thread.images.length > 0 ? (
          <div className="mb-3 max-w-xl">
            <Link
              href={`/threads/${thread.slug}`}
              className="block overflow-hidden rounded-xl border border-border/50"
            >
              {thread.images.length === 1 ? (
                <div className="relative aspect-16/9 bg-muted">
                  <img
                    src={thread.images[0].image_url}
                    alt=""
                    className="h-full w-full object-cover transition-opacity hover:opacity-95"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ) : thread.images.length === 2 ? (
                <div className="grid grid-cols-2 gap-0.5 bg-border/50">
                  {thread.images.map((img) => (
                    <div key={img.id} className="relative aspect-16/9 bg-muted">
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
                <div className="grid grid-cols-3 gap-0.5 bg-border/50">
                  {thread.images.map((img) => (
                    <div key={img.id} className="relative aspect-16/9 bg-muted">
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
                <div className="grid grid-cols-2 gap-0.5 bg-border/50">
                  {thread.images.slice(0, 4).map((img, idx) => (
                    <div key={img.id} className="relative aspect-16/9 bg-muted">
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
            </Link>
          </div>
        ) : thread.image_url ? (
          <div className="mb-3 max-w-xl">
            <Link
              href={`/threads/${thread.slug}`}
              className="block overflow-hidden rounded-xl border border-border/50"
            >
              <div className="relative aspect-16/9 bg-muted">
                <img
                  src={thread.image_url}
                  alt=""
                  className="h-full w-full object-cover transition-opacity hover:opacity-95"
                  loading="lazy"
                    decoding="async"
                />
              </div>
            </Link>
          </div>
        ) : null}

        {/* Footer: komentar, like, simpan */}
        <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-border/50">
          <Link
            href={`/threads/${thread.slug}`}
            aria-label={`${thread.comments_count} komentar`}
            className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-muted-foreground hover:text-foreground"
          >
            <MessageSquare className="size-3.5" aria-hidden />
            <span>{thread.comments_count}</span>
          </Link>

          <ThreadActions
            threadSlug={thread.slug}
            threadTitle={thread.title}
            isLiked={thread.is_liked}
            likesCount={thread.likes_count}
            isBookmarked={thread.is_bookmarked}
          />
        </div>
      </div>
    </li>
  );
}

const relative = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' });

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

function timeAgo(value: string | null): string | null {
  if (!value) return null;

  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return null;

  const diff = timestamp - Date.now();
  const distance = Math.abs(diff);

  if (distance < MINUTE) return 'baru saja';
  if (distance < HOUR) return relative.format(Math.round(diff / MINUTE), 'minute');
  if (distance < DAY) return relative.format(Math.round(diff / HOUR), 'hour');
  if (distance < WEEK) return relative.format(Math.round(diff / DAY), 'day');

  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function fullDate(value: string | null): string | undefined {
  if (!value) return undefined;

  return new Date(value).toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
}
