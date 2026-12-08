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
    oldEmailVerified?: boolean;
};

export function EmailUpdateDialog({
    open,
    onOpenChange,
    currentEmail,
    pendingEmail,
    oldEmailVerified = false,
}: EmailUpdateDialogProps) {
    const [step, setStep] = useState<'verify-old' | 'new-email'>(oldEmailVerified ? 'new-email' : 'verify-old');
    const [oldOtpSent, setOldOtpSent] = useState(false);
    const [newOtpSent, setNewOtpSent] = useState(Boolean(pendingEmail));

    const sendOldOtpForm = useForm({});
    const verifyOldForm = useForm({
        old_code: '',
    });

    const newEmailForm = useForm({
        new_email: pendingEmail ?? '',
    });

    const verifyNewForm = useForm({
        code: '',
    });

    useEffect(() => {
        if (oldEmailVerified) {
            setStep('new-email');
        }
        if (pendingEmail) {
            newEmailForm.setData('new_email', pendingEmail);
            setNewOtpSent(true);
        }
    }, [oldEmailVerified, pendingEmail]);

    const handleSendOldOtp = () => {
        sendOldOtpForm.post('/settings/email/send-old-otp', {
            preserveScroll: true,
            onSuccess: () => {
                setOldOtpSent(true);
            },
        });
    };

    const submitVerifyOld: FormEventHandler = (e) => {
        e.preventDefault();
        verifyOldForm.post('/settings/email/verify-old', {
            preserveScroll: true,
            onSuccess: () => {
                verifyOldForm.reset();
                setStep('new-email');
            },
        });
    };

    const submitNewEmailOtp: FormEventHandler = (e) => {
        e.preventDefault();
        newEmailForm.post('/settings/email/send-otp', {
            preserveScroll: true,
            onSuccess: () => {
                setNewOtpSent(true);
                verifyNewForm.reset();
            },
        });
    };

    const submitVerifyNew: FormEventHandler = (e) => {
        e.preventDefault();
        verifyNewForm.post('/settings/email/verify', {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                setStep('verify-old');
                setOldOtpSent(false);
                setNewOtpSent(false);
                verifyOldForm.reset();
                newEmailForm.reset();
                verifyNewForm.reset();
            },
        });
    };

    const handleClose = (nextOpen: boolean) => {
        onOpenChange(nextOpen);
        if (!nextOpen && !oldEmailVerified && !pendingEmail) {
            setStep('verify-old');
            setOldOtpSent(false);
            setNewOtpSent(false);
            verifyOldForm.reset();
            newEmailForm.reset();
            verifyNewForm.reset();
        }
    };

    const targetNewEmail = pendingEmail || newEmailForm.data.new_email;
    const trimmedNewEmail = newEmailForm.data.new_email.trim().toLowerCase();
    const newEmailDomain = trimmedNewEmail.includes('@') ? (trimmedNewEmail.split('@')[1] ?? '') : '';
    const isNewEmailGmail = /^[^\s@]+@gmail\.com$/.test(trimmedNewEmail);
    const newEmailDomainInvalid =
        trimmedNewEmail.includes('@') &&
        ((newEmailDomain.length > 0 && !'gmail.com'.startsWith(newEmailDomain)) ||
            (newEmailDomain.includes('.') && newEmailDomain !== 'gmail.com'));

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {step === 'verify-old' ? (
                            <>
                                <Shield className="size-5" />
                                Verifikasi Email Lama
                            </>
                        ) : (
                            <>
                                <Mail className="size-5" />
                                Email Baru & Verifikasi OTP
                            </>
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        {step === 'verify-old'
                            ? oldOtpSent
                                ? `Masukkan kode OTP 6 digit yang telah dikirim ke ${currentEmail}.`
                                : 'Untuk keamanan, kirim dan verifikasi kode OTP ke email lama Anda terlebih dahulu.'
                            : newOtpSent
                              ? `Kode OTP telah dikirim ke ${targetNewEmail}. Masukkan kode OTP untuk menyimpan email baru.`
                              : 'Email lama terverifikasi. Masukkan email baru Anda lalu kirim kode OTP.'}
                    </DialogDescription>
                </DialogHeader>

                {step === 'verify-old' ? (
                    <form onSubmit={submitVerifyOld} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="current-email">Email saat ini</Label>
                            <div className="flex gap-2">
                                <Input id="current-email" type="email" value={currentEmail} disabled className="bg-muted" />
                                <Button
                                    type="button"
                                    variant={oldOtpSent ? 'outline' : 'default'}
                                    onClick={handleSendOldOtp}
                                    disabled={sendOldOtpForm.processing}
                                    className="shrink-0"
                                >
                                    {sendOldOtpForm.processing
                                        ? 'Mengirim...'
                                        : oldOtpSent
                                          ? 'Kirim Ulang'
                                          : 'Kirim OTP'}
                                </Button>
                            </div>
                        </div>

                        {oldOtpSent && (
                            <div className="space-y-2">
                                <Label htmlFor="old-otp-code">Kode OTP Email Lama (6 digit)</Label>
                                <Input
                                    id="old-otp-code"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={verifyOldForm.data.old_code}
                                    onChange={(e) => verifyOldForm.setData('old_code', e.target.value.replace(/\D/g, ''))}
                                    placeholder="123456"
                                    className="text-center text-lg tracking-widest"
                                    autoComplete="one-time-code"
                                    required
                                />
                            </div>
                        )}

                        <InputError message={verifyOldForm.errors.old_code || (sendOldOtpForm.errors as Record<string, string>).old_code} />

                        <div className="flex justify-end gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => handleClose(false)}
                                disabled={verifyOldForm.processing || sendOldOtpForm.processing}
                            >
                                Batal
                            </Button>
                            {oldOtpSent && (
                                <Button
                                    type="submit"
                                    disabled={verifyOldForm.processing || verifyOldForm.data.old_code.length !== 6}
                                >
                                    {verifyOldForm.processing ? 'Memverifikasi...' : 'Lanjutkan'}
                                </Button>
                            )}
                        </div>
                    </form>
                ) : (
                    <div className="space-y-4">
                        <form onSubmit={submitNewEmailOtp} className="space-y-2">
                            <Label htmlFor="new-email">Email baru</Label>
                            <div className="flex gap-2">
                                <Input
                                    id="new-email"
                                    type="email"
                                    aria-invalid={newEmailDomainInvalid}
                                    className={newEmailDomainInvalid ? 'border-destructive focus-visible:ring-destructive' : ''}
                                    value={newEmailForm.data.new_email}
                                    onChange={(e) => newEmailForm.setData('new_email', e.target.value.toLowerCase())}
                                    placeholder="nama@gmail.com"
                                    autoComplete="off"
                                    required
                                />
                                <Button
                                    type="submit"
                                    variant={newOtpSent ? 'outline' : 'default'}
                                    disabled={newEmailForm.processing || !isNewEmailGmail}
                                    className="shrink-0"
                                >
                                    {newEmailForm.processing
                                        ? 'Mengirim...'
                                        : newOtpSent
                                          ? 'Kirim Ulang'
                                          : 'Kirim OTP'}
                                </Button>
                            </div>
                            {newEmailDomainInvalid && (
                                <p className="text-destructive text-xs">
                                    Domain email tidak didukung. Hanya email @gmail.com yang didukung.
                                </p>
                            )}
                            <InputError message={newEmailForm.errors.new_email} />
                        </form>

                        <form onSubmit={submitVerifyNew} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="new-otp-code">Kode OTP Email Baru (6 digit)</Label>
                                <Input
                                    id="new-otp-code"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={verifyNewForm.data.code}
                                    onChange={(e) => verifyNewForm.setData('code', e.target.value.replace(/\D/g, ''))}
                                    placeholder="123456"
                                    className="text-center text-lg tracking-widest"
                                    autoComplete="one-time-code"
                                    disabled={!newOtpSent}
                                    required
                                />
                                <InputError message={verifyNewForm.errors.code} />
                            </div>

                            <div className="flex justify-end gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => handleClose(false)}
                                    disabled={verifyNewForm.processing}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={!newOtpSent || verifyNewForm.processing || verifyNewForm.data.code.length !== 6}
                                >
                                    {verifyNewForm.processing ? 'Memverifikasi...' : 'Simpan Email Baru'}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
