import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAppearance } from '@/hooks/use-appearance';

type Props = {
  thread?: {
    id: number;
    title: string;
    category: { id: number; name: string; slug: string };
    user: {
      id: number;
      name: string;
      username: string | null;
      avatar: string | null;
    };
  };
};

export function ThreadHeader({ thread }: Props) {
  const { auth } = usePage<{ auth: { user: { name: string; avatar: string | null; username: string | null } | null } }>().props;
  const { appearance, updateAppearance } = useAppearance();
  const isDark =
    appearance === 'dark' ||
    (appearance === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const userAvatar = auth?.user?.avatar ?? null;
  const userName = auth?.user?.name ?? '';
  const userUsername = auth?.user?.username ?? null;

  return (
    <header className="border-border bg-background sticky top-0 z-20 border-b">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          <span className="text-sm">Kembali</span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-9 place-items-center rounded-md transition-colors"
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          {auth?.user ? (
            <>
              <Link
                href="/profile"
                className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-3 py-2 transition-colors"
              >
                <Avatar className="size-8">
                  {userAvatar ? (
                    <AvatarImage src={userAvatar} alt={userName} />
                  ) : (
                    <AvatarFallback>{userName.charAt(0)}</AvatarFallback>
                  )}
                </Avatar>
              </Link>
              <Button asChild size="sm">
                <Link href="/threads/create">Buat Postingan</Link>
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-3 py-2 text-sm transition-colors"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-90"
              >
                Daftar
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
