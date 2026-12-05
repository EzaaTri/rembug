import { Link } from '@inertiajs/react';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description: string;
}

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    return (
        <div className="bg-background text-foreground flex min-h-svh items-center justify-center px-6 py-12">
            <div className="w-full max-w-sm">
                {/* Logo & brand */}
                <Link href={route('home')} className="mb-10 flex items-center justify-center gap-2.5">
                    <img src="/favicon.png" alt="Rembug" className="size-9 rounded-lg" />
                    <span className="text-xl font-semibold tracking-tight">Rembug</span>
                </Link>

                {/* Judul */}
                <div className="mb-8 text-center">
                    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                    {description && <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{description}</p>}
                </div>

                {/* Form tanpa card */}
                <div className="w-full">{children}</div>
            </div>
        </div>
    );
}
