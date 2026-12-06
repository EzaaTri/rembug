import { FormEventHandler, useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, Shield } from 'lucide-react';

type EmailUpdateDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    currentEmail: string;
    pendingEmail: string | null;
};

export function EmailUpdateDialog({ open, onOpenChange, currentEmail, pendingEmail }: EmailUpdateDialogProps) {
    const [step, setStep] = useState<'input' | 'verify'>('input');

    const emailForm = useForm({
        new_email: '',
    });

    const verifyForm = useForm({
        code: '',
    });

    useEffect(() => {
        if (pendingEmail) {
            setStep('verify');
        }
    }, [pendingEmail]);

    const submitEmail: FormEventHandler = (e) => {
        e.preventDefault();
        emailForm.post(route('email.send-otp'), {
            preserveScroll: true,
            onSuccess: () => {
                setStep('verify');
            },
        });
    };

    const submitVerify: FormEventHandler = (e) => {
        e.preventDefault();
        verifyForm.post(route('email.verify'), {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                setStep('input');
                emailForm.reset();
                verifyForm.reset();
            },
        });
    };

    const handleClose = () => {
        onOpenChange(false);
        if (!pendingEmail) {
            setStep('input');
            emailForm.reset();
            verifyForm.reset();
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {step === 'input' ? (
                            <>
                                <Mail className="size-5" />
                                Ubah Email
                            </>
                        ) : (
                            <>
                                <Shield className="size-5" />
                                Verifikasi Email Baru
                            </>
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        {step === 'input'
                            ? 'Masukkan alamat email baru Anda. Kami akan mengirim kode OTP untuk verifikasi.'
                            : `Kode OTP telah dikirim ke ${pendingEmail || emailForm.data.new_email}. Periksa inbox Anda.`}
                    </DialogDescription>
                </DialogHeader>

                {step === 'input' ? (
                    <form onSubmit={submitEmail} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="current-email">Email saat ini</Label>
                            <Input id="current-email" type="email" value={currentEmail} disabled className="bg-muted" />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="new-email">Email baru</Label>
                            <Input
                                id="new-email"
                                type="email"
                                value={emailForm.data.new_email}
                                onChange={(e) => emailForm.setData('new_email', e.target.value)}
                                placeholder="email-baru@example.com"
                                autoComplete="off"
                                required
                            />
                            <InputError message={emailForm.errors.new_email} />
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={handleClose}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={emailForm.processing}>
                                {emailForm.processing ? 'Mengirim...' : 'Kirim Kode OTP'}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={submitVerify} className="space-y-4">
                        <div className="bg-muted/50 rounded-lg border p-3 text-sm">
                            <p className="text-muted-foreground">Email baru: {pendingEmail || emailForm.data.new_email}</p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="otp-code">Kode OTP (6 digit)</Label>
                            <Input
                                id="otp-code"
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={verifyForm.data.code}
                                onChange={(e) => verifyForm.setData('code', e.target.value.replace(/\D/g, ''))}
                                placeholder="123456"
                                className="text-center text-lg tracking-widest"
                                autoComplete="one-time-code"
                                required
                            />
                            <InputError message={verifyForm.errors.code} />
                        </div>

                        <p className="text-muted-foreground text-xs">
                            Tidak menerima kode?{' '}
                            <button
                                type="button"
                                onClick={() => {
                                    verifyForm.reset();
                                    setStep('input');
                                }}
                                className="text-foreground underline underline-offset-2 hover:no-underline"
                            >
                                Kirim ulang
                            </button>
                        </p>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={handleClose} disabled={verifyForm.processing}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={verifyForm.processing || verifyForm.data.code.length !== 6}>
                                {verifyForm.processing ? 'Memverifikasi...' : 'Verifikasi'}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
