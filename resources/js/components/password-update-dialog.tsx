import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForm } from '@inertiajs/react';
import { Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

type PasswordUpdateDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export function PasswordUpdateDialog({ open, onOpenChange }: PasswordUpdateDialogProps) {
    const [step, setStep] = useState<'verify' | 'update'>('verify');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const form = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const resetAndClose = () => {
        if (form.processing) return;
        onOpenChange(false);
        setStep('verify');
        setShowCurrent(false);
        setShowNew(false);
        setShowConfirm(false);
        form.reset();
        form.clearErrors();
    };

    const hasMinLength = form.data.password.length >= 8;
    const hasLetter = /[a-zA-Z]/.test(form.data.password);
    const hasNumber = /\d/.test(form.data.password);
    const isPasswordValid = hasMinLength && hasLetter && hasNumber;
    const passwordInvalid = form.data.password.length > 0 && !isPasswordValid;
    const passwordsMismatch =
        form.data.password_confirmation.length > 0 && form.data.password !== form.data.password_confirmation;
    const passwordsMatch =
        form.data.password.length > 0 &&
        form.data.password_confirmation.length > 0 &&
        form.data.password === form.data.password_confirmation;
    const canSubmitUpdate = !form.processing && isPasswordValid && passwordsMatch;

    const submitVerify: FormEventHandler = (e) => {
        e.preventDefault();
        form.post('/settings/password/verify', {
            preserveScroll: true,
            onSuccess: () => {
                form.clearErrors();
                setStep('update');
            },
        });
    };

    const submitUpdate: FormEventHandler = (e) => {
        e.preventDefault();
        if (!canSubmitUpdate) return;
        form.put('/settings/password', {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                setStep('verify');
                setShowCurrent(false);
                setShowNew(false);
                setShowConfirm(false);
                form.reset();
                form.clearErrors();
            },
            onError: (errors) => {
                if (errors.current_password) {
                    setStep('verify');
                }
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && resetAndClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {step === 'verify' ? (
                            <>
                                <Lock className="size-5" />
                                Verifikasi Kata Sandi
                            </>
                        ) : (
                            <>
                                <KeyRound className="size-5" />
                                Kata Sandi Baru
                            </>
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        {step === 'verify'
                            ? 'Masukkan kata sandi lama Anda terlebih dahulu untuk melanjutkan.'
                            : 'Masukkan kata sandi baru dan konfirmasi kata sandi baru Anda.'}
                    </DialogDescription>
                </DialogHeader>

                {step === 'verify' ? (
                    <form onSubmit={submitVerify} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="current-password">Kata sandi lama</Label>
                            <div className="relative">
                                <Input
                                    id="current-password"
                                    type={showCurrent ? 'text' : 'password'}
                                    value={form.data.current_password}
                                    onChange={(e) => form.setData('current_password', e.target.value)}
                                    placeholder="Masukkan kata sandi saat ini"
                                    autoComplete="current-password"
                                    className="pr-10"
                                    required
                                    autoFocus
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrent((v) => !v)}
                                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
                                    aria-label={showCurrent ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                >
                                    {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                </button>
                            </div>
                            <InputError message={form.errors.current_password} />
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={resetAndClose} disabled={form.processing}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing || !form.data.current_password}>
                                {form.processing ? 'Memeriksa...' : 'Lanjutkan'}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={submitUpdate} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="new-password">Kata sandi baru</Label>
                            <div className="relative">
                                <Input
                                    id="new-password"
                                    type={showNew ? 'text' : 'password'}
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    placeholder="Minimal 8 karakter (huruf & angka)"
                                    autoComplete="new-password"
                                    aria-invalid={passwordInvalid}
                                    className={`pr-10 ${passwordInvalid ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                                    required
                                    autoFocus
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNew((v) => !v)}
                                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
                                    aria-label={showNew ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                >
                                    {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                </button>
                            </div>
                            {passwordInvalid && (
                                <p className="text-destructive text-xs">
                                    Kata sandi minimal 8 karakter serta mengandung huruf dan angka.
                                </p>
                            )}
                            <InputError message={form.errors.password} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirm-password">Konfirmasi kata sandi baru</Label>
                            <div className="relative">
                                <Input
                                    id="confirm-password"
                                    type={showConfirm ? 'text' : 'password'}
                                    value={form.data.password_confirmation}
                                    onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                    placeholder="Ulangi kata sandi baru"
                                    autoComplete="new-password"
                                    aria-invalid={passwordsMismatch}
                                    className={`pr-10 ${passwordsMismatch ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm((v) => !v)}
                                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
                                    aria-label={showConfirm ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                >
                                    {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                </button>
                            </div>
                            {passwordsMismatch && <p className="text-destructive text-xs">Kata sandi tidak cocok.</p>}
                            {passwordsMatch && <p className="text-xs text-emerald-600 dark:text-emerald-400">Kata sandi cocok.</p>}
                            <InputError message={form.errors.password_confirmation} />
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    form.clearErrors();
                                    setStep('verify');
                                }}
                                disabled={form.processing}
                            >
                                Kembali
                            </Button>
                            <Button type="submit" disabled={!canSubmitUpdate}>
                                {form.processing ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
