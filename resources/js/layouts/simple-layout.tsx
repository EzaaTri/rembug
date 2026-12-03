import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SimpleLayoutProps {
    children: React.ReactNode;
    backUrl?: string;
    backLabel?: string;
}

export default function SimpleLayout({ children, backUrl = '/', backLabel = 'Kembali' }: SimpleLayoutProps) {
    return (
        <div className="bg-background text-foreground min-h-screen">
            <header className="border-border bg-background sticky top-0 z-20 border-b">
                <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
                    <Button asChild variant="ghost" size="sm">
                        <Link href={backUrl} className="flex items-center gap-2">
                            <ArrowLeft className="size-4" />
                            {backLabel}
                        </Link>
                    </Button>
                </div>
            </header>

            <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8">
                {children}
            </main>
        </div>
    );
}
