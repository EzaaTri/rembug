import { FormEventHandler, useState } from 'react';
import { useForm } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Shield } from 'lucide-react';

type DeleteAccountDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    userEmail: string;
};

export function DeleteAccountDialog({ open, onOpenChange, userEmail }: DeleteAccountDialogProps) {
    const [step, setStep] = useState<'confirm' | 'verify'>('confirm');

    const otpForm = useForm<{ otp?: string }>({});

    const verifyForm = useForm({
        code: '',
    });

    const sendOtp = () => {
        otpForm.post(route('account.send-otp'), {
            preserveScroll: true,
            onSuccess: () => {
                setStep('verify');
            },
        });
    };

    const submitDelete: FormEventHandler = (e) => {
        e.preventDefault();
        verifyForm.delete(route('account.destroy'), {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
            },
        });
    };

    const handleClose = () => {
        if (!verifyForm.processing) {
            onOpenChange(false);
            setStep('confirm');
            verifyForm.reset();
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {step === 'confirm' ? (
                            <>
                                <AlertTriangle className="size-5 text-destructive" />
                                Hapus Akun
                            </>
                        ) : (
                            <>
                                <Shield className="size-5" />
                                Verifikasi Penghapusan Akun
                            </>
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        {step === 'confirm'
                            ? 'Tindakan ini tidak dapat dibatalkan. Semua data Anda akan dihapus secara permanen.'
                            : `Kode OTP telah dikirim ke ${userEmail}. Masukkan kode untuk menyelesaikan penghapusan akun.`}
                    </DialogDescription>
                </DialogHeader>

                {step === 'confirm' ? (
                    <div className="space-y-4">
                        <div className="bg-muted/50 border-border rounded-lg border p-4 space-y-2">
                            <p className="text-sm font-medium">Data yang akan dihapus:</p>
                            <ul className="text-muted-foreground ml-4 list-disc space-y-1 text-sm">
                                <li>Profil dan informasi akun</li>
                                <li>Semua thread yang dibuat</li>
                                <li>Semua komentar dan balasan</li>
                                <li>Riwayat likes dan bookmarks</li>
                            </ul>
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={handleClose}>
                                Batal
                            </Button>
                            <Button type="button" variant="destructive" onClick={sendOtp} disabled={otpForm.processing}>
                                {otpForm.processing ? 'Mengirim...' : 'Lanjutkan Hapus Akun'}
                            </Button>
                        </div>
                        <InputError message={otpForm.errors.otp} />
                    </div>
                ) : (
                    <form onSubmit={submitDelete} className="space-y-4">
                        <div className="bg-muted/50 rounded-lg border p-3 text-sm">
                            <p className="text-muted-foreground">Kode dikirim ke: {userEmail}</p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="delete-otp-code">Kode OTP (6 digit)</Label>
                            <Input
                                id="delete-otp-code"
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
                                    sendOtp();
                                }}
                                disabled={otpForm.processing}
                                className="text-foreground underline underline-offset-2 hover:no-underline disabled:opacity-50"
                            >
                                Kirim ulang
                            </button>
                        </p>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={handleClose} disabled={verifyForm.processing}>
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={verifyForm.processing || verifyForm.data.code.length !== 6}
                            >
                                {verifyForm.processing ? 'Menghapus...' : 'Hapus Akun'}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
