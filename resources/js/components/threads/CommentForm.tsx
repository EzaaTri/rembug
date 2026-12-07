import { Link, useForm, usePage } from '@inertiajs/react';
import { Send } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MentionDropdown } from '@/components/ui/mention-dropdown';
import { useInitials } from '@/hooks/use-initials';
import { type MentionUser, useUserMentionSearch } from '@/hooks/use-user-mention-search';
import { ChangeEvent, FormEventHandler, KeyboardEvent, useEffect, useRef, useState } from 'react';

type Props = {
  threadSlug: string;
  parentId?: string | null;
  onSuccess?: () => void;
  placeholder?: string;
};

type MentionRange = {
  start: number;
  end: number;
  query: string;
};

function findMentionAtCursor(text: string, cursor: number): MentionRange | null {
  const beforeCursor = text.slice(0, cursor);
  const match = beforeCursor.match(/(?:^|\s)@([a-zA-Z0-9_.-]{0,30})$/);
  if (!match) return null;

  const query = match[1];
  const start = cursor - query.length - 1; // index of '@'
  return { start, end: cursor, query };
}

export function CommentForm({
  threadSlug,
  parentId = null,
  onSuccess,
  placeholder = 'Tulis komentar Anda... (ketik @ untuk menyebut pengguna)',
}: Props) {
  const { auth } = usePage<{ auth: { user: { name: string; avatar?: string | null } | null } }>().props;
  const getInitials = useInitials();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data, setData, post, processing, errors, reset } = useForm({
    body: '',
    parent_id: parentId,
  });

  const [mentionRange, setMentionRange] = useState<MentionRange | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { users, loading } = useUserMentionSearch(mentionRange ? mentionRange.query : null);

  useEffect(() => {
    setSelectedIndex(0);
  }, [mentionRange?.query, users.length]);

  const updateMentionFromElement = (el: HTMLTextAreaElement, value: string) => {
    const cursor = el.selectionStart ?? value.length;
    setMentionRange(findMentionAtCursor(value, cursor));
  };

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = e.target.value;
    setData('body', nextValue);
    updateMentionFromElement(e.target, nextValue);
  };

  const handleSelectMention = (user: MentionUser) => {
    if (!mentionRange) return;
    const before = data.body.slice(0, mentionRange.start);
    const after = data.body.slice(mentionRange.end);
    const insertion = `@${user.username} `;
    const nextBody = `${before}${insertion}${after}`;
    const nextCursor = before.length + insertion.length;

    setData('body', nextBody);
    setMentionRange(null);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!mentionRange || users.length === 0) {
      if (e.key === 'Escape' && mentionRange) {
        setMentionRange(null);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % users.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + users.length) % users.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const target = users[selectedIndex] ?? users[0];
      if (target) handleSelectMention(target);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setMentionRange(null);
    }
  };

  const handleSubmit: FormEventHandler = (e) => {
    e.preventDefault();
    setMentionRange(null);
    post(`/threads/${threadSlug}/comments`, {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        if (onSuccess) onSuccess();
      },
    });
  };

  if (!auth?.user) {
    return (
      <Card className="border-border bg-muted/30 p-6 text-center">
        <p className="text-muted-foreground text-sm">
          Silakan{' '}
          <Link
            href="/login"
            className="text-foreground font-medium underline underline-offset-4 hover:no-underline"
          >
            masuk
          </Link>{' '}
          atau{' '}
          <Link
            href="/register"
            className="text-foreground font-medium underline underline-offset-4 hover:no-underline"
          >
            daftar
          </Link>{' '}
          untuk berkomentar.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex gap-3">
      <div>
        {auth.user.avatar ? (
          <Avatar className="size-8">
            <AvatarImage src={auth.user.avatar} alt={auth.user.name} className="object-cover" />
            <AvatarFallback className="text-xs font-semibold">{getInitials(auth.user.name)}</AvatarFallback>
          </Avatar>
        ) : (
          <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">
            {getInitials(auth.user.name)}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex-1">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={data.body}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onClick={(e) => updateMentionFromElement(e.currentTarget, data.body)}
            onBlur={() => setTimeout(() => setMentionRange(null), 150)}
            placeholder={placeholder}
            className="border-input bg-background placeholder:text-muted-foreground focus-visible:ring-ring min-h-[100px] w-full resize-none rounded-md border px-3 py-2 text-sm outline-hidden focus-visible:ring-2"
            rows={3}
          />
          {mentionRange && (
            <MentionDropdown
              users={users}
              loading={loading}
              selectedIndex={selectedIndex}
              onSelect={handleSelectMention}
              onHover={setSelectedIndex}
            />
          )}
        </div>
        {errors.body && <p className="text-destructive mt-2 text-sm">{errors.body}</p>}
        <div className="mt-3 flex items-center justify-between">
          <div className="text-muted-foreground text-xs">
            Ketik <span className="font-medium text-foreground">@username</span> untuk menyebut pengguna
          </div>
          <Button type="submit" size="sm" disabled={!data.body.trim() || processing}>
            <Send className="size-4" />
            {processing ? 'Mengirim...' : 'Kirim'}
          </Button>
        </div>
      </form>
    </div>
  );
}
