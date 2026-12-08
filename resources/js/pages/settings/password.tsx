import InputError from '@/components/input-error';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';

import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Password settings',
        href: '/settings/password',
    },
];

export default function Password() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const { data, setData, errors, put, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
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
    const canSubmit = !processing && data.current_password.length > 0 && isPasswordValid && passwordsMatch;

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();
        if (!canSubmit) return;

        put('/settings/password', {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Profile settings" />

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title="Update password" description="Ensure your account is using a long, random password to stay secure" />

                    <form onSubmit={updatePassword} className="space-y-6">
                        <div className="grid gap-2">
                            <Label htmlFor="current_password">Current password</Label>

                            <Input
                                id="current_password"
                                ref={currentPasswordInput}
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                type="password"
                                className="mt-1 block w-full"
                                autoComplete="current-password"
                                placeholder="Current password"
                            />

                            <InputError message={errors.current_password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password">New password</Label>

                            <Input
                                id="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                type="password"
                                aria-invalid={passwordInvalid}
                                className={`mt-1 block w-full ${passwordInvalid ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                                autoComplete="new-password"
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
                            <Label htmlFor="password_confirmation">Confirm password</Label>

                            <Input
                                id="password_confirmation"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                type="password"
                                aria-invalid={passwordsMismatch}
                                className={`mt-1 block w-full ${passwordsMismatch ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                                autoComplete="new-password"
                                placeholder="Confirm password"
                            />

                            {passwordsMismatch && <p className="text-destructive text-xs">Kata sandi tidak cocok.</p>}
                            {passwordsMatch && <p className="text-xs text-emerald-600 dark:text-emerald-400">Kata sandi cocok.</p>}
                            <InputError message={errors.password_confirmation} />
                        </div>

                        <div className="flex items-center gap-4">
                            <Button disabled={!canSubmit}>Save password</Button>

                            <Transition
                                show={recentlySuccessful}
                                enter="transition ease-in-out"
                                enterFrom="opacity-0"
                                leave="transition ease-in-out"
                                leaveTo="opacity-0"
                            >
                                <p className="text-sm text-neutral-600">Saved</p>
                            </Transition>
                        </div>
                    </form>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
