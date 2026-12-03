import { ChevronDown, ChevronRight, MoreVertical, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { useInitials } from '@/hooks/use-initials';
import { usePage } from '@inertiajs/react';
import { useState } from 'react';

type User = {
  id: number;
  name: string;
  username: string | null;
  avatar: string | null;
};

type Comment = {
  id: number;
  body: string;
  created_at: string;
  parent_id: number | null;
  user: User;
  replies: Comment[];
};

type Props = {
  comments: Comment[];
  depth?: number;
  threadId: number;
  formatDate: (value: string) => string;
  relativeTime: (value: string) => string;
};

const AVATAR_TONES = [
  'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
  'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300',
];

export function CommentTree({
  comments,
  depth = 0,
  threadId,
  formatDate,
  relativeTime,
}: Props) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const { auth } = usePage<{ auth: { user: { name: string } | null } }>().props;
  const getInitials = useInitials();

  const toggleExpand = (commentId: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(commentId)) {
        next.delete(commentId);
      } else {
        next.add(commentId);
      }
      return next;
    });
  };

  const hasReplies = (comment: Comment) => comment.replies.length > 0;
  const showReplyButton = auth?.user && depth < 3;

  return (
    <div className="space-y-4">
      {comments.map((comment) => {
        const isExpanded = expanded.has(comment.id);
        const avatarTone = AVATAR_TONES[comment.user.id % AVATAR_TONES.length];
        const initials = getInitials(comment.user.name);

        return (
          <div key={comment.id} className="group">
            <div
              className={cn(
                'flex gap-3 pb-4',
                depth > 0 && 'border-l border-border pl-4',
              )}
            >
              {depth > 0 && (
                <div className="relative -left-2 mt-6 h-px w-3 bg-border" />
              )}

              <div className="flex min-w-0 flex-1 gap-3">
                <div className="pt-1">
                  {comment.user.avatar ? (
                    <Avatar className="size-8">
                      <AvatarImage src={comment.user.avatar} alt="" />
                      <AvatarFallback className="text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  ) : (
                    <span
                      className={cn(
                        'flex size-8 items-center justify-center rounded-full text-xs font-semibold ring-1 ring-inset ring-black/5 dark:ring-white/10',
                        avatarTone,
                      )}
                    >
                      {initials}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-baseline gap-2">
                    <span className="font-medium text-foreground">
                      {comment.user.username || comment.user.name}
                    </span>
                    <time
                      className="text-muted-foreground text-xs"
                      dateTime={comment.created_at}
                      title={formatDate(comment.created_at)}
                    >
                      {relativeTime(comment.created_at)}
                    </time>
                  </div>

                  <div className="text-foreground/90 whitespace-pre-wrap text-sm">
                    {comment.body}
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs transition-colors">
                      <ThumbsUp className="size-3.5" />
                      <span>0</span>
                    </button>

                    <button className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs transition-colors">
                      <ThumbsDown className="size-3.5" />
                    </button>

                    {showReplyButton && (
                      <button className="text-muted-foreground hover:text-foreground text-xs transition-colors">
                        Balas
                      </button>
                    )}

                    <button className="text-muted-foreground hover:text-foreground ml-auto text-xs transition-colors">
                      <MoreVertical className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {hasReplies(comment) && (
              <div className="ml-12">
                <button
                  onClick={() => toggleExpand(comment.id)}
                  className="text-muted-foreground hover:text-foreground mb-2 flex items-center gap-1 text-xs font-medium transition-colors"
                >
                  {isExpanded ? (
                    <ChevronDown className="size-3" />
                  ) : (
                    <ChevronRight className="size-3" />
                  )}
                  <span>
                    {isExpanded ? 'Sembunyikan' : 'Lihat'}{' '}
                    {comment.replies.length} balasan
                  </span>
                </button>

                {isExpanded && (
                  <CommentTree
                    comments={comment.replies}
                    depth={depth + 1}
                    threadId={threadId}
                    formatDate={formatDate}
                    relativeTime={relativeTime}
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
