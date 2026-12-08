import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff, LoaderCircle, Lock, Mail, User } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

type RegisterForm = {
    name: string;
    username: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm<RegisterForm>({
        name: '',
        username: '',
        email: '',
        password: '',
        password_confirmation: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const trimmedEmail = data.email.trim().toLowerCase();
    const emailDomain = trimmedEmail.includes('@') ? (trimmedEmail.split('@')[1] ?? '') : '';
    const isEmailGmail = /^[^\s@]+@gmail\.com$/.test(trimmedEmail);
    const emailDomainInvalid =
        trimmedEmail.includes('@') &&
        ((emailDomain.length > 0 && !'gmail.com'.startsWith(emailDomain)) ||
            (emailDomain.includes('.') && emailDomain !== 'gmail.com'));

    const hasMinLength = data.password.length >= 8;
    const hasLetter = /[a-zA-Z]/.test(data.password);
    const hasNumber = /\d/.test(data.password);
    const isPasswordValid = hasMinLength && hasLetter && hasNumber;
    const passwordInvalid = data.password.length > 0 && !isPasswordValid;
    const passwordsMismatch = data.password_confirmation.length > 0 && data.password !== data.password_confirmation;
    const passwordsMatch =
        data.password.length > 0 && data.password_confirmation.length > 0 && data.password === data.password_confirmation;
    const canSubmit =
        !processing &&
        data.name.trim().length > 0 &&
        isEmailGmail &&
        isPasswordValid &&
        passwordsMatch;

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (!canSubmit) return;
        post('/register', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthLayout title="Buat akun baru" description="">
            <Head title="Daftar" />

            <form className="flex flex-col gap-5" onSubmit={submit}>
                <div className="grid gap-2">
                    <Label htmlFor="name">Nama lengkap</Label>
                    <div className="relative">
                        <User className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                        <Input
                            id="name"
                            type="text"
                            required
                            autoFocus
                            autoComplete="name"
                            className="h-11 pl-10"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            disabled={processing}
                            placeholder="Nama lengkap Anda"
                        />
                    </div>
                    <InputError message={errors.name} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="username">
                        Username <span className="text-muted-foreground font-normal">(opsional)</span>
                    </Label>
                    <div className="relative">
                        <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm">
                            @
                        </span>
                        <Input
                            id="username"
                            type="text"
                            autoComplete="username"
                            className="h-11 pl-8"
                            value={data.username}
                            onChange={(e) => setData('username', e.target.value.toLowerCase())}
                            disabled={processing}
                            placeholder="username"
                            maxLength={30}
                        />
                    </div>
                    <p className="text-muted-foreground text-xs">
                        Jika kosong, username dibuat otomatis dan bisa diubah nanti.
                    </p>
                    <InputError message={errors.username} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                        <Mail className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                        <Input
                            id="email"
                            type="email"
                            required
                            autoComplete="email"
                            aria-invalid={emailDomainInvalid}
                            className={`h-11 pl-10 ${emailDomainInvalid ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value.toLowerCase())}
                            disabled={processing}
                            placeholder="nama@gmail.com"
                        />
                    </div>
                    {emailDomainInvalid && (
                        <p className="text-destructive text-xs">
                            Domain email tidak didukung. Hanya email @gmail.com yang didukung.
                        </p>
                    )}
                    <InputError message={errors.email} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="password">Kata sandi</Label>
                    <div className="relative">
                        <Lock className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                        <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            aria-invalid={passwordInvalid}
                            className={`h-11 pr-10 pl-10 ${passwordInvalid ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            disabled={processing}
                            placeholder="Minimal 8 karakter (huruf & angka)"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 transition-colors"
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        >
                            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                    </div>
                    {passwordInvalid && (
                        <p className="text-destructive text-xs">
                            Kata sandi minimal 8 karakter serta mengandung huruf dan angka.
                        </p>
                    )}
                    <InputError message={errors.password} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="password_confirmation">Konfirmasi kata sandi</Label>
                    <div className="relative">
                        <Lock className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                        <Input
                            id="password_confirmation"
                            type={showConfirm ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            aria-invalid={passwordsMismatch}
                            className={`h-11 pr-10 pl-10 ${passwordsMismatch ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            disabled={processing}
                            placeholder="Ulangi kata sandi"
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirm(!showConfirm)}
                            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 transition-colors"
                            aria-label={showConfirm ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                        >
                            {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                    </div>
                    {passwordsMismatch && <p className="text-destructive text-xs">Kata sandi tidak cocok.</p>}
                    {passwordsMatch && <p className="text-xs text-emerald-600 dark:text-emerald-400">Kata sandi cocok.</p>}
                    <InputError message={errors.password_confirmation} />
                </div>

                <Button type="submit" className="mt-1 h-11 w-full text-sm font-medium" disabled={!canSubmit}>
                    {processing && <LoaderCircle className="mr-2 size-4 animate-spin" />}
                    Buat akun
                </Button>
            </form>

            <p className="text-muted-foreground mt-8 text-center text-sm">
                Sudah punya akun?{' '}
                <TextLink href={route('login')} className="text-foreground font-medium">
                    Masuk
                </TextLink>
            </p>
        </AuthLayout>
    );
}
