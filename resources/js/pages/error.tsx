import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Home, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
    status: number;
};

const ERROR_CONTENT: Record<number, { title: string; description: string }> = {
    403: {
        title: 'Akses Ditolak',
        description: 'Maaf, Anda tidak memiliki izin untuk mengakses halaman atau melakukan tindakan ini.',
    },
    404: {
        title: 'Halaman Tidak Ditemukan',
        description: 'Maaf, halaman atau utas yang Anda cari tidak ditemukan atau sudah dihapus.',
    },
    419: {
        title: 'Sesi Kedaluwarsa',
        description: 'Halaman sudah terlalu lama tidak aktif. Silakan muat ulang halaman dan coba kembali.',
    },
    429: {
        title: 'Terlalu Banyak Permintaan',
        description: 'Anda mengirim terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.',
    },
    500: {
        title: 'Terjadi Kesalahan Server',
        description: 'Maaf, terjadi kendala pada server kami. Silakan coba beberapa saat lagi.',
    },
    503: {
        title: 'Sedang Dalam Pemeliharaan',
        description: 'Rembug sedang dalam pemeliharaan singkat. Silakan kembali beberapa saat lagi.',
    },
};

export default function ErrorPage({ status }: Props) {
    const content = ERROR_CONTENT[status] ?? {
        title: 'Terjadi Kesalahan',
        description: 'Maaf, permintaan Anda tidak dapat diproses saat ini.',
    };

    return (
        <div className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center px-4 py-12">
            <Head title={`${status} — ${content.title}`} />

            <div className="mx-auto w-full max-w-md text-center">
                <Link href="/" className="mb-8 inline-flex items-center gap-2.5">
                    <img src="/favicon.png" alt="Rembug" className="size-7 rounded-md" />
                    <span className="text-lg font-semibold tracking-tight">Rembug</span>
                </Link>

                <div className="border-border bg-card rounded-2xl border p-8 shadow-xs">
                    <div className="bg-primary/10 text-primary mx-auto mb-4 flex size-12 items-center justify-center rounded-xl">
                        <ShieldAlert className="size-6" />
                    </div>

                    <p className="text-primary text-xs font-semibold tracking-wider uppercase">Error {status}</p>
                    <h1 className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl">{content.title}</h1>
                    <p className="text-muted-foreground mt-2.5 text-sm leading-relaxed">{content.description}</p>

                    <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                if (window.history.length > 1) {
                                    window.history.back();
                                } else {
                                    window.location.href = '/';
                                }
                            }}
                        >
                            <ArrowLeft className="size-4" />
                            Kembali
                        </Button>
                        <Button asChild>
                            <Link href="/">
                                <Home className="size-4" />
                                Ke Beranda
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
