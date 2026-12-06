import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AdminLayout from '@/layouts/admin-layout';
import { router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

type TagItem = {
    id: string;
    name: string;
    slug: string;
    threads_count: number;
};

export default function AdminTags({ tags }: { tags: TagItem[] }) {
    const [targetDelete, setTargetDelete] = useState<TagItem | null>(null);
    const [targetEdit, setTargetEdit] = useState<TagItem | null>(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
    });

    const editForm = useForm({
        name: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('admin.tags.store'), {
            preserveScroll: true,
            onSuccess: () => reset('name'),
        });
    };

    const openEdit = (tag: TagItem) => {
        setTargetEdit(tag);
        editForm.setData('name', tag.name);
        editForm.clearErrors();
    };

    const submitEdit: FormEventHandler = (e) => {
        e.preventDefault();
        if (!targetEdit) return;
        editForm.patch(route('admin.tags.update', targetEdit.id), {
            preserveScroll: true,
            onSuccess: () => {
                setTargetEdit(null);
                editForm.reset();
            },
        });
    };

    const confirmDelete = () => {
        if (!targetDelete) return;
        router.delete(route('admin.tags.destroy', targetDelete.id), {
            preserveScroll: true,
            onFinish: () => setTargetDelete(null),
        });
    };

    return (
        <AdminLayout title="Kelola Tag">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Kelola Tag</h1>
                <p className="text-muted-foreground text-sm">Tambah, ubah, atau hapus tag utas.</p>
            </div>

            <form onSubmit={submit} className="space-y-2">
                <div className="flex max-w-md gap-2">
                    <Input
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        placeholder="Nama tag baru (misal: Teknologi)"
                        maxLength={50}
                        required
                    />
                    <Button type="submit" disabled={processing || !data.name.trim()}>
                        <Plus className="mr-1.5 size-4" />
                        Tambah
                    </Button>
                </div>
                <InputError message={errors.name} />
            </form>

            {tags.length === 0 ? (
                <div className="border-border bg-card rounded-2xl border p-10 text-center">
                    <p className="text-muted-foreground text-sm">Belum ada tag.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {tags.map((tag) => (
                        <div key={tag.id} className="border-border bg-card flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
                            <div className="min-w-0">
                                <p className="truncate font-medium">#{tag.name}</p>
                                <p className="text-muted-foreground text-xs">{tag.threads_count} utas</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => openEdit(tag)}
                                    aria-label={`Edit tag ${tag.name}`}
                                    className="text-muted-foreground hover:text-foreground size-8"
                                >
                                    <Pencil className="size-4" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setTargetDelete(tag)}
                                    aria-label={`Hapus tag ${tag.name}`}
                                    className="text-muted-foreground hover:text-destructive size-8"
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Dialog open={targetEdit !== null} onOpenChange={(open) => !open && setTargetEdit(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit Tag</DialogTitle>
                        <DialogDescription>
                            Ubah nama tag <span className="font-semibold">#{targetEdit?.name}</span>.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitEdit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-tag-name">Nama Tag</Label>
                            <Input
                                id="edit-tag-name"
                                value={editForm.data.name}
                                onChange={(e) => editForm.setData('name', e.target.value)}
                                maxLength={50}
                                required
                                autoFocus
                            />
                            <InputError message={editForm.errors.name || (editForm.errors as Record<string, string>).edit_name} />
                        </div>
                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button type="button" variant="outline" onClick={() => setTargetEdit(null)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={editForm.processing || !editForm.data.name.trim()}>
                                {editForm.processing ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={targetDelete !== null}
                onOpenChange={(open) => !open && setTargetDelete(null)}
                title="Hapus tag ini?"
                description={targetDelete ? `Tag "#${targetDelete.name}" akan dihapus dari semua utas.` : ''}
                confirmText="Hapus Tag"
                variant="destructive"
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
