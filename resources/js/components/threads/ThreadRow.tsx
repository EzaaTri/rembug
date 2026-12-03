import { Link } from '@inertiajs/react';
import { Lock, MessageSquare, Pin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInitials } from '@/hooks/use-initials';

type Thread = {
  id: number;
  title: string;
  slug: string;
  is_pinned: boolean;
  is_locked: boolean;
  comments_count: number;
  votes_count: number;
  views_count: number;
  last_activity_at: string | null;
  user: { id: number; name: string; username: string | null };
  category: { id: number; name: string; slug: string };
};

type Props = {
  thread: Thread;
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

export function ThreadRow({ thread }: Props) {
  const getInitials = useInitials();
  const initials = getInitials(thread.user.name);
  const activity = timeAgo(thread.last_activity_at);
  const author = thread.user.username ?? thread.user.name;
  const avatarTone = AVATAR_TONES[thread.user.id % AVATAR_TONES.length];

  return (
    <li>
      <Link
        href={`/threads/${thread.slug}`}
        className={cn(
          'group flex items-center justify-between gap-4 py-5 transition-colors hover:bg-muted/50 sm:-mx-3 sm:rounded-lg sm:px-3',
          thread.is_pinned && 'bg-muted/25',
        )}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
          <span
            aria-hidden
            className={cn(
              'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1 ring-inset ring-black/5 dark:ring-white/10 sm:mt-0',
              avatarTone,
            )}
          >
            {initials}
          </span>

          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 text-[15px] leading-snug font-medium text-foreground group-hover:underline underline-offset-4">
              {thread.title}
            </h2>

            <div className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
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

              <span aria-hidden>·</span>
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
        </div>

        <div className="shrink-0 pl-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium tabular-nums',
              thread.comments_count === 0
                ? 'text-muted-foreground/50'
                : 'bg-muted/60 text-muted-foreground',
            )}
          >
            <MessageSquare className="size-3.5" aria-hidden />
            <span>{thread.comments_count}</span>
          </span>
        </div>
      </Link>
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
