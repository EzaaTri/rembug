import { Head, router, useForm } from '@inertiajs/react';
import { LoaderCircle, Mail, ShieldCheck } from 'lucide-react';
import { FormEventHandler, useEffect, useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

interface OtpForm {
    email: string;
    code: string;
}

export default function VerifyOtp({ email, status }: { email: string; status?: string }) {
    const { data, setData, post, processing, errors, reset } = useForm<OtpForm>({
        email,
        code: '',
    });

    const [countdown, setCountdown] = useState(30);
    const [resending, setResending] = useState(false);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('register.verify-otp'), {
            onFinish: () => reset('code'),
        });
    };

    const resend = () => {
        setResending(true);
        router.post(
            route('register.resend-otp'),
            { email },
            {
                preserveScroll: true,
                onSuccess: () => setCountdown(30),
                onFinish: () => setResending(false),
            },
        );
    };

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    return (
        <AuthLayout title="Verifikasi email Anda" description="Masukkan kode 6 digit yang baru saja dikirim ke email Anda">
            <Head title="Verifikasi Email" />

            <div className="mb-6 flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Mail className="size-4" />
                </div>
                <div className="min-w-0">
                    <p className="text-muted-foreground text-xs">Kode dikirim ke</p>
                    <p className="truncate font-medium">{email}</p>
                </div>
            </div>

            {status && (
                <div className="mb-5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
                    {status}
                </div>
            )}

            <form className="flex flex-col gap-5" onSubmit={submit}>
                <div className="grid gap-2">
                    <Label htmlFor="code">Kode Verifikasi</Label>
                    <Input
                        id="code"
                        type="text"
                        inputMode="numeric"
                        required
                        autoFocus
                        maxLength={6}
                        value={data.code}
                        onChange={(e) => setData('code', e.target.value.replace(/\D/g, ''))}
                        disabled={processing}
                        placeholder="000000"
                        className="h-14 text-center font-mono text-2xl tracking-[0.5em]"
                    />
                    <InputError message={errors.code || errors.email} />
                </div>

                <Button type="submit" className="h-11 w-full text-sm font-medium" disabled={processing}>
                    {processing ? (
                        <LoaderCircle className="mr-2 size-4 animate-spin" />
                    ) : (
                        <ShieldCheck className="mr-2 size-4" />
                    )}
                    Verifikasi & Masuk
                </Button>
            </form>

            <div className="mt-6 text-center text-sm">
                <span className="text-muted-foreground">Tidak menerima kode? </span>
                {countdown > 0 ? (
                    <span className="text-muted-foreground font-medium">Kirim ulang dalam {countdown} dtk</span>
                ) : (
                    <button
                        type="button"
                        onClick={resend}
                        disabled={resending}
                        className="text-foreground font-medium underline underline-offset-4 hover:opacity-80 disabled:opacity-50"
                    >
                        {resending ? 'Mengirim...' : 'Kirim ulang kode'}
                    </button>
                )}
            </div>

            <p className="text-muted-foreground mt-6 text-center text-sm">
                Salah email?{' '}
                <TextLink href={route('register')} className="text-foreground font-medium">
                    Kembali ke pendaftaran
                </TextLink>
            </p>
        </AuthLayout>
    );
}
