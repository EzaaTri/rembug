import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

interface ResetPasswordProps {
    token: string;
    email: string;
}

type ResetPasswordForm = {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const { data, setData, post, processing, errors, reset } = useForm<ResetPasswordForm>({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const hasMinLength = data.password.length >= 8;
    const hasLetter = /[a-zA-Z]/.test(data.password);
    const hasNumber = /\d/.test(data.password);
    const isPasswordValid = hasMinLength && hasLetter && hasNumber;
    const passwordInvalid = data.password.length > 0 && !isPasswordValid;
    const passwordsMismatch = data.password_confirmation.length > 0 && data.password !== data.password_confirmation;
    const passwordsMatch =
        data.password.length > 0 && data.password_confirmation.length > 0 && data.password === data.password_confirmation;
    const canSubmit = !processing && data.email.trim().length > 0 && isPasswordValid && passwordsMatch;

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (!canSubmit) return;
        post('/reset-password', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthLayout title="Atur ulang kata sandi" description="Masukkan kata sandi baru Anda di bawah ini">
            <Head title="Atur ulang kata sandi" />

            <form onSubmit={submit}>
                <div className="grid gap-6">
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            value={data.email}
                            className="mt-1 block w-full"
                            readOnly
                            onChange={(e) => setData('email', e.target.value)}
                        />
                        <InputError message={errors.email} className="mt-2" />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="password">Kata sandi baru</Label>
                        <Input
                            id="password"
                            type="password"
                            name="password"
                            autoComplete="new-password"
                            value={data.password}
                            aria-invalid={passwordInvalid}
                            className={`mt-1 block w-full ${passwordInvalid ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                            autoFocus
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Minimal 8 karakter (huruf & angka)"
                        />
                        {passwordInvalid && (
                            <p className="text-destructive text-xs">
                                Kata sandi minimal 8 karakter serta mengandung huruf dan angka.
                            </p>
                        )}
                        <InputError message={errors.password} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="password_confirmation">Konfirmasi kata sandi</Label>
                        <Input
                            id="password_confirmation"
                            type="password"
                            name="password_confirmation"
                            autoComplete="new-password"
                            value={data.password_confirmation}
                            aria-invalid={passwordsMismatch}
                            className={`mt-1 block w-full ${passwordsMismatch ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            placeholder="Ulangi kata sandi baru"
                        />
                        {passwordsMismatch && <p className="text-destructive text-xs">Kata sandi tidak cocok.</p>}
                        {passwordsMatch && <p className="text-xs text-emerald-600 dark:text-emerald-400">Kata sandi cocok.</p>}
                        <InputError message={errors.password_confirmation} className="mt-2" />
                    </div>

                    <Button type="submit" className="mt-4 w-full" disabled={!canSubmit}>
                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        Atur ulang kata sandi
                    </Button>
                </div>
            </form>
        </AuthLayout>
    );
}
