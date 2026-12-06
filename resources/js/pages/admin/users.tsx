import { Pagination } from '@/components/threads/Pagination';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useInitials } from '@/hooks/use-initials';
import AdminLayout from '@/layouts/admin-layout';
import { type SharedData } from '@/types';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { Ban, CheckCircle2, Search, Shield, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

type UserItem = {
    id: string;
    name: string;
    username: string;
    email: string;
    role: 'user' | 'admin' | 'superadmin';
    banned_at: string | null;
    ban_reason: string | null;
    avatar?: string | null;
    threads_count: number;
    comments_count: number;
    created_at: string;
};

type UsersProps = {
    users: {
        data: UserItem[];
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filters: {
        search: string;
        role: string;
        status: string;
    };
};

const ROLE_LABELS: Record<UserItem['role'], string> = {
    user: 'Pengguna',
    admin: 'Admin',
    superadmin: 'Superadmin',
};

export default function AdminUsers({ users, filters }: UsersProps) {
    const { auth } = usePage<SharedData>().props;
    const getInitials = useInitials();
    const isSuperAdmin = auth.user.role === 'superadmin';

    const [search, setSearch] = useState(filters.search);
    const [targetDelete, setTargetDelete] = useState<UserItem | null>(null);
    const [targetRoleChange, setTargetRoleChange] = useState<UserItem | null>(null);
    const [targetBan, setTargetBan] = useState<UserItem | null>(null);
    const [targetUnban, setTargetUnban] = useState<UserItem | null>(null);

    const banForm = useForm({
        reason: '',
    });

    const applyFilter = (nextSearch: string, nextRole: string, nextStatus: string) => {
        const params: Record<string, string> = {};
        if (nextSearch.trim()) params.search = nextSearch.trim();
        if (nextRole) params.role = nextRole;
        if (nextStatus) params.status = nextStatus;
        router.get(route('admin.users.index'), params, { preserveState: true, replace: true });
    };

    const handleSearch: FormEventHandler = (e) => {
        e.preventDefault();
        applyFilter(search, filters.role, filters.status);
    };

    const confirmRoleChange = () => {
        if (!targetRoleChange) return;
        const nextRole = targetRoleChange.role === 'admin' ? 'user' : 'admin';
        router.patch(
            route('admin.users.update-role', targetRoleChange.id),
            { role: nextRole },
            {
                preserveScroll: true,
                onFinish: () => setTargetRoleChange(null),
            },
        );
    };

    const submitBan: FormEventHandler = (e) => {
        e.preventDefault();
        if (!targetBan) return;
        banForm.patch(route('admin.users.ban', targetBan.id), {
            preserveScroll: true,
            onSuccess: () => {
                setTargetBan(null);
                banForm.reset();
            },
        });
    };

    const confirmUnban = () => {
        if (!targetUnban) return;
        router.patch(
            route('admin.users.ban', targetUnban.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setTargetUnban(null),
            },
        );
    };

    const confirmDelete = () => {
        if (!targetDelete) return;
        router.delete(route('admin.users.destroy', targetDelete.id), {
            preserveScroll: true,
            onFinish: () => setTargetDelete(null),
        });
    };

    return (
        <AdminLayout title="Kelola Pengguna">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Kelola Pengguna</h1>
                    <p className="text-muted-foreground text-sm">
                        {isSuperAdmin
                            ? 'Lihat daftar pengguna, bekukan akun, atur role admin, atau hapus akun.'
                            : 'Lihat daftar pengguna terdaftar dan bekukan akun bermasalah.'}
                    </p>
                </div>

                <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-80">
                    <div className="relative flex-1">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama, username, email..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Cari
                    </Button>
                </form>
            </div>

            <div className="flex flex-wrap gap-2">
                {[
                    { role: '', status: '', label: 'Semua' },
                    { role: 'superadmin', status: '', label: 'Superadmin' },
                    { role: 'admin', status: '', label: 'Admin' },
                    { role: 'user', status: '', label: 'Pengguna' },
                    { role: '', status: 'banned', label: 'Dibekukan' },
                ].map((opt) => {
                    const active = filters.role === opt.role && filters.status === opt.status;
                    return (
                        <Button
                            key={opt.label}
                            type="button"
                            size="sm"
                            variant={active ? 'default' : 'outline'}
                            onClick={() => applyFilter(search, opt.role, opt.status)}
                        >
                            {opt.label}
                        </Button>
                    );
                })}
            </div>

            {users.data.length === 0 ? (
                <div className="border-border bg-card rounded-2xl border p-10 text-center">
                    <p className="text-muted-foreground text-sm">Tidak ada pengguna ditemukan.</p>
                </div>
            ) : (
                <div className="border-border bg-card divide-border divide-y rounded-2xl border">
                    {users.data.map((user) => {
                        const isSelf = user.id === auth.user.id;
                        const isBanned = user.banned_at !== null;
                        const canManageRoleOrDelete = isSuperAdmin && !isSelf && user.role !== 'superadmin';
                        const canBan = !isSelf && user.role !== 'superadmin' && (isSuperAdmin || user.role === 'user');

                        return (
                            <div key={user.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-center gap-3">
                                    <Avatar className="size-10 shrink-0">
                                        {user.avatar && <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />}
                                        <AvatarFallback className="text-xs font-semibold">{getInitials(user.name)}</AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <Link href={`/u/${user.username}`} className="truncate font-medium hover:underline">
                                                {user.name}
                                            </Link>
                                            <span className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium">
                                                {user.role === 'superadmin' && <ShieldCheck className="size-3" />}
                                                {user.role === 'admin' && <Shield className="size-3" />}
                                                {ROLE_LABELS[user.role]}
                                            </span>
                                            {isBanned && (
                                                <span className="bg-destructive/15 text-destructive inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium">
                                                    <Ban className="size-3" />
                                                    Dibekukan
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-muted-foreground truncate text-xs">
                                            @{user.username} · {user.email} · {user.threads_count} utas · {user.comments_count} komentar
                                        </p>
                                        {isBanned && user.ban_reason && (
                                            <p className="text-destructive mt-0.5 truncate text-xs">Alasan: {user.ban_reason}</p>
                                        )}
                                    </div>
                                </div>

                                {(canBan || canManageRoleOrDelete) && (
                                    <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                                        {canBan && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    if (isBanned) {
                                                        setTargetUnban(user);
                                                    } else {
                                                        banForm.reset();
                                                        setTargetBan(user);
                                                    }
                                                }}
                                            >
                                                {isBanned ? (
                                                    <>
                                                        <CheckCircle2 className="mr-1.5 size-3.5" />
                                                        Cabut Ban
                                                    </>
                                                ) : (
                                                    <>
                                                        <Ban className="mr-1.5 size-3.5" />
                                                        Bekukan
                                                    </>
                                                )}
                                            </Button>
                                        )}

                                        {canManageRoleOrDelete && (
                                            <>
                                                <Button type="button" variant="outline" size="sm" onClick={() => setTargetRoleChange(user)}>
                                                    {user.role === 'admin' ? (
                                                        <>
                                                            <ShieldOff className="mr-1.5 size-3.5" />
                                                            Copot Admin
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Shield className="mr-1.5 size-3.5" />
                                                            Jadikan Admin
                                                        </>
                                                    )}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() => setTargetDelete(user)}
                                                    aria-label={`Hapus ${user.name}`}
                                                    className="text-destructive border-border hover:bg-destructive/10 hover:text-destructive size-8"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <Pagination
                currentPage={users.current_page}
                lastPage={users.last_page}
                prevPageUrl={users.prev_page_url}
                nextPageUrl={users.next_page_url}
            />

            {/* Dialog Bekukan Pengguna */}
            <Dialog open={targetBan !== null} onOpenChange={(open) => !open && setTargetBan(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Bekukan akun pengguna?</DialogTitle>
                        <DialogDescription>
                            Akun <span className="font-semibold">{targetBan?.name}</span> (@{targetBan?.username}) tidak akan dapat masuk atau
                            beraktivitas hingga pembekuan dicabut.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitBan} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="ban-reason">Alasan pembekuan (opsional)</Label>
                            <Input
                                id="ban-reason"
                                value={banForm.data.reason}
                                onChange={(e) => banForm.setData('reason', e.target.value)}
                                placeholder="Misal: Spam berulang atau pelanggaran aturan"
                                maxLength={500}
                            />
                        </div>
                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button type="button" variant="outline" onClick={() => setTargetBan(null)}>
                                Batal
                            </Button>
                            <Button type="submit" variant="destructive" disabled={banForm.processing}>
                                {banForm.processing ? 'Memproses...' : 'Bekukan Akun'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Konfirmasi Cabut Ban */}
            <ConfirmDialog
                open={targetUnban !== null}
                onOpenChange={(open) => !open && setTargetUnban(null)}
                title="Cabut pembekuan akun?"
                description={targetUnban ? `Akun ${targetUnban.name} (@${targetUnban.username}) akan dapat kembali menggunakan Rembug.` : ''}
                confirmText="Cabut Ban"
                onConfirm={confirmUnban}
            />

            {/* Konfirmasi Ubah Role */}
            <ConfirmDialog
                open={targetRoleChange !== null}
                onOpenChange={(open) => !open && setTargetRoleChange(null)}
                title={targetRoleChange?.role === 'admin' ? 'Copot status Admin?' : 'Jadikan sebagai Admin?'}
                description={
                    targetRoleChange
                        ? targetRoleChange.role === 'admin'
                            ? `${targetRoleChange.name} (@${targetRoleChange.username}) akan dikembalikan menjadi pengguna biasa.`
                            : `${targetRoleChange.name} (@${targetRoleChange.username}) akan mendapat akses ke Panel Admin untuk moderasi konten.`
                        : ''
                }
                confirmText={targetRoleChange?.role === 'admin' ? 'Copot Admin' : 'Jadikan Admin'}
                onConfirm={confirmRoleChange}
            />

            {/* Konfirmasi Hapus Akun */}
            <ConfirmDialog
                open={targetDelete !== null}
                onOpenChange={(open) => !open && setTargetDelete(null)}
                title="Hapus akun pengguna?"
                description={targetDelete ? `Akun ${targetDelete.name} (@${targetDelete.username}) beserta seluruh datanya akan dihapus permanen.` : ''}
                confirmText="Hapus Akun"
                variant="destructive"
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
