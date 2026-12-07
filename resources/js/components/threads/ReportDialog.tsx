import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { useForm } from '@inertiajs/react';
import { Flag } from 'lucide-react';
import { FormEventHandler } from 'react';

type ReportDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    threadSlug: string;
    title: string;
};

const PRESET_REASONS = [
    'Spam atau promosi',
    'Bahasa kasar / pelecehan',
    'Informasi menyesatkan',
    'Di luar topik',
];

export function ReportDialog({ open, onOpenChange, threadSlug, title }: ReportDialogProps) {
    const { toast } = useToast();
    const form = useForm({
        reason: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        form.post(`/threads/${threadSlug}/report`, {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                form.reset();
                toast({
                    title: 'Berhasil!',
                    description: 'Utas telah dilaporkan.',
                    variant: 'success',
                });
            },
            onError: (errors) => {
                toast({
                    title: 'Gagal',
                    description: errors.reason || 'Tidak dapat melaporkan utas.',
                    variant: 'destructive',
                });
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[calc(100%-2rem)] rounded-2xl sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Flag className="size-5" />
                        Laporkan Utas
                    </DialogTitle>
                    <DialogDescription>
                        Anda melaporkan utas: <span className="font-semibold">"{title}"</span>
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="reason">Alasan laporan</Label>
                        <div className="flex flex-wrap gap-1.5">
                            {PRESET_REASONS.map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => form.setData('reason', preset)}
                                    className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                                        form.data.reason === preset
                                            ? 'border-primary bg-primary/10 text-primary font-medium'
                                            : 'border-border text-muted-foreground hover:bg-muted'
                                    }`}
                                >
                                    {preset}
                                </button>
                            ))}
                        </div>
                        <Input
                            id="reason"
                            value={form.data.reason}
                            onChange={(e) => form.setData('reason', e.target.value)}
                            placeholder="Jelaskan alasan Anda (opsional)"
                        />
                        {form.errors.reason && (
                            <p className="text-destructive text-xs font-medium">{form.errors.reason}</p>
                        )}
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Batal
                        </Button>
                        <Button type="submit" variant="destructive" disabled={form.processing}>
                            {form.processing ? 'Mengirim...' : 'Laporkan'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
