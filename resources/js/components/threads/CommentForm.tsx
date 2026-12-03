import { Link, useForm, usePage } from '@inertiajs/react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useInitials } from '@/hooks/use-initials';
import { FormEventHandler } from 'react';

type Props = {
  threadSlug: string;
  parentId?: number | null;
  onSuccess?: () => void;
  placeholder?: string;
};

export function CommentForm({ threadSlug, parentId = null, onSuccess, placeholder = 'Tulis komentar Anda...' }: Props) {
  const { auth } = usePage<{ auth: { user: { name: string } | null } }>().props;
  const getInitials = useInitials();

  const { data, setData, post, processing, errors, reset } = useForm({
    body: '',
    parent_id: parentId,
  });

  const handleSubmit: FormEventHandler = (e) => {
    e.preventDefault();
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
        <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">
          {getInitials(auth.user.name)}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex-1">
        <textarea
          value={data.body}
          onChange={(e) => setData('body', e.target.value)}
          placeholder="Tulis komentar Anda..."
          className="border-input bg-background placeholder:text-muted-foreground focus-visible:ring-ring min-h-[100px] w-full resize-none rounded-md border px-3 py-2 text-sm outline-hidden focus-visible:ring-2"
          rows={3}
        />
        {errors.body && <p className="text-destructive mt-2 text-sm">{errors.body}</p>}
        <div className="mt-3 flex items-center justify-between">
          <div className="text-muted-foreground text-xs">
            Markdown didukung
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
