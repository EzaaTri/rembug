import { ChevronDown, ChevronRight, MoreVertical, ThumbsDown, ThumbsUp } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { profileUrl } from '@/lib/profile-url';
import { useInitials } from '@/hooks/use-initials';
import { Link, usePage, router } from '@inertiajs/react';
import { useState } from 'react';
import { CommentForm } from './CommentForm';

type User = {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
};

type Comment = {
  id: string;
  body: string;
  created_at: string;
  parent_id: string | null;
  user: User;
  likes_count: number;
  is_liked: boolean;
  replies: Comment[];
};

type Props = {
  comments: Comment[];
  depth?: number;
  threadSlug: string;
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
  comments: initialComments,
  depth = 0,
  threadSlug,
  formatDate,
  relativeTime,
}: Props) {
  const [comments, setComments] = useState(initialComments);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [targetCommentId, setTargetCommentId] = useState<string | null>(null);
  const { auth, csrf_token } = usePage<{ auth: { user: { id: string; name: string } | null }, csrf_token: string }>().props;
  const getInitials = useInitials();
  const { toast } = useToast();

  const toggleExpand = (commentId: string) => {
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

  const handleDelete = (commentId: string) => {
    setTargetCommentId(commentId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (targetCommentId) {
      router.delete(`/comments/${targetCommentId}`, {
        preserveScroll: true,
        onSuccess: () => {
          toast({
            title: 'Berhasil!',
            description: 'Komentar berhasil dihapus.',
            variant: 'success',
          });
        },
        onError: () => {
          toast({
            title: 'Gagal',
            description: 'Tidak dapat menghapus komentar.',
            variant: 'destructive',
          });
        },
      });
    }
    setDeleteDialogOpen(false);
  };

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState('');

  const handleEditSubmit = async (commentId: string, body: string) => {
    try {
      const res = await fetch(`/comments/${commentId}`, {
        method: 'PATCH',
        headers: {
          'X-CSRF-TOKEN': csrf_token,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId ? { ...c, body } : c
        )
      );
      setEditingCommentId(null);
      setEditingBody('');
      toast({
        title: 'Berhasil!',
        description: 'Komentar berhasil diperbarui.',
        variant: 'success',
      });
    } catch {
      toast({
        title: 'Gagal',
        description: 'Tidak dapat memperbarui komentar.',
        variant: 'destructive',
      });
    }
  };

  const handleReport = async (commentId: string) => {
    setTargetCommentId(commentId);
    setReportDialogOpen(true);
  };

  const confirmReport = async () => {
    if (!auth?.user || !csrf_token || !targetCommentId) return;
    
    try {
      const res = await fetch(`/comments/${targetCommentId}/report`, {
        method: 'POST',
        headers: {
          'X-CSRF-TOKEN': csrf_token,
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      toast({
        title: 'Berhasil!',
        description: 'Komentar telah dilaporkan.',
        variant: 'success',
      });
    } catch (e) {
      console.error('Report error', e);
      toast({
        title: 'Gagal',
        description: 'Tidak dapat melaporkan komentar.',
        variant: 'destructive',
      });
    }
    setReportDialogOpen(false);
  };

  const toggleLike = async (commentId: string) => {
    if (!auth?.user || !csrf_token) return;

    const updateComment = (comments: Comment[]): Comment[] => {
      return comments.map(c => {
        if (c.id === commentId) {
          return {
            ...c,
            is_liked: !c.is_liked,
            likes_count: c.is_liked ? c.likes_count - 1 : c.likes_count + 1,
          };
        }
        if (c.replies.length > 0) {
          return { ...c, replies: updateComment(c.replies) };
        }
        return c;
      });
    };

    // Optimistic update
    setComments(prev => updateComment(prev));

    const comment = comments.find(c => c.id === commentId);
    if (!comment) return;

    const method = comment.is_liked ? 'DELETE' : 'POST';
    try {
      const res = await fetch(`/comments/${commentId}/like`, {
        method,
        headers: {
          'X-CSRF-TOKEN': csrf_token,
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      // Update with server response
      setComments(prev => prev.map(c => {
        if (c.id === commentId) {
          return { ...c, is_liked: data.liked, likes_count: data.likes_count };
        }
        return c;
      }));
    } catch (e) {
      console.error('Like comment error', e);
      // Revert on error
      setComments(prev => updateComment(prev));
    }
  };

  const hasReplies = (comment: Comment) => comment.replies.length > 0;
  const showReplyButton = auth?.user && depth < 3;

  const toneIndex = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
    }
    return hash % AVATAR_TONES.length;
  };

  return (
    <div className="space-y-4">
      {comments.map((comment) => {
        const isExpanded = expanded.has(comment.id);
        const avatarTone = AVATAR_TONES[toneIndex(comment.user.id)];
        const initials = getInitials(comment.user.name);

        return (
          <div key={comment.id} className="group">
            <div
              className={cn(
                'flex gap-2.5 sm:gap-3 pb-4',
                depth > 0 && 'border-l border-border pl-3 sm:pl-4',
              )}
            >
              {depth > 0 && (
                <div className="relative -left-2 mt-6 hidden h-px w-3 bg-border sm:block" />
              )}

              <div className="flex min-w-0 flex-1 gap-2.5 sm:gap-3">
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
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <Link
                      href={profileUrl(comment.user)}
                      className="truncate text-sm font-medium text-foreground hover:underline underline-offset-4 sm:text-base"
                    >
                      {comment.user.username || comment.user.name}
                    </Link>
                    <time
                      className="text-muted-foreground text-xs"
                      dateTime={comment.created_at}
                      title={formatDate(comment.created_at)}
                    >
                      {relativeTime(comment.created_at)}
                    </time>
                  </div>

                  {editingCommentId === comment.id ? (
                    <div className="flex flex-col gap-2">
                      <textarea
                        value={editingBody}
                        onChange={(e) => setEditingBody(e.target.value)}
                        rows={2}
                        className="border border-input rounded p-2 text-sm w-full"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleEditSubmit(comment.id, editingBody)}>
                          Simpan
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditingCommentId(null)}>
                          Batal
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-foreground/90 break-words whitespace-pre-wrap text-sm">
                      {comment.body}
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      onClick={() => toggleLike(comment.id)}
                      disabled={!auth?.user}
                      className={`text-xs inline-flex items-center gap-1 transition-colors ${
                        comment.is_liked
                          ? 'text-primary font-medium'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <ThumbsUp className="size-3.5" />
                      <span>{comment.likes_count}</span>
                    </button>

                    <button className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs transition-colors">
                      <ThumbsDown className="size-3.5" />
                    </button>

                    {showReplyButton && (
                      <button
                        onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                        className="text-muted-foreground hover:text-foreground text-xs transition-colors"
                      >
                        {replyingTo === comment.id ? 'Batal' : 'Balas'}
                      </button>
                    )}

                    {auth?.user && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="text-muted-foreground hover:text-foreground ml-auto p-1 transition-colors">
                            <MoreVertical className="size-3.5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {auth.user.id === comment.user.id ? (
                            <>
                              <DropdownMenuItem
                                onClick={() => {
                                  setEditingCommentId(comment.id);
                                  setEditingBody(comment.body);
                                }}
                              >
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDelete(comment.id)}
                                className="text-destructive focus:text-destructive"
                              >
                                Hapus
                              </DropdownMenuItem>
                            </>
                          ) : (
                            <DropdownMenuItem onClick={() => handleReport(comment.id)}>
                              Laporkan
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  {replyingTo === comment.id && (
                    <div className="mt-3 pt-2">
                      <CommentForm
                        threadSlug={threadSlug}
                        parentId={comment.id}
                        onSuccess={() => setReplyingTo(null)}
                        placeholder={`Membalas @${comment.user.username || comment.user.name}...`}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {hasReplies(comment) && (
              <div className="ml-4 sm:ml-10">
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
                    threadSlug={threadSlug}
                    formatDate={formatDate}
                    relativeTime={relativeTime}
                  />
                )}
              </div>
            )}
          </div>
        );
      })}

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Hapus Komentar"
        description="Apakah Anda yakin ingin menghapus komentar ini? Tindakan ini tidak bisa dibatalkan."
        confirmText="Hapus"
        onConfirm={confirmDelete}
      />
      
      <ConfirmDialog
        open={reportDialogOpen}
        onOpenChange={setReportDialogOpen}
        title="Laporkan Komentar"
        description="Apakah Anda yakin ingin melaporkan komentar ini?"
        confirmText="Laporkan"
        onConfirm={confirmReport}
      />
    </div>
  );
}
