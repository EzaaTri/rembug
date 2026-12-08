import { type SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Camera, ImagePlus, Lock, Mail, Trash, Trash2 } from 'lucide-react';
import { ChangeEvent, FormEventHandler, useEffect, useRef, useState } from 'react';

import { BannerCropDialog } from '@/components/banner-crop-dialog';
import { DeleteAccountDialog } from '@/components/delete-account-dialog';
import { EmailUpdateDialog } from '@/components/email-update-dialog';
import InputError from '@/components/input-error';
import { PasswordUpdateDialog } from '@/components/password-update-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ImageLightbox } from '@/components/ui/image-lightbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { useInitials } from '@/hooks/use-initials';

const BIO_MAX = 160;
type ProfileForm = {
    _method: 'patch';
    name: string;
    username: string;
    email: string;
    bio: string;
    avatar: File | null;
    banner: File | null;
    remove_banner: boolean;
};

export default function Profile({
    mustVerifyEmail,
    status,
    pendingEmail,
    oldEmailVerified = false,
}: {
    mustVerifyEmail: boolean;
    status?: string;
    pendingEmail?: string | null;
    oldEmailVerified?: boolean;
}) {
    const { auth } = usePage<SharedData>().props;
    const { toast } = useToast();
    const getInitials = useInitials();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const bannerInputRef = useRef<HTMLInputElement>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(auth.user.avatar ?? null);
    const [bannerPreview, setBannerPreview] = useState<string | null>(auth.user.banner ?? null);
    const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
    const [cropSrc, setCropSrc] = useState<string | null>(null);
    const [emailDialogOpen, setEmailDialogOpen] = useState(false);
    const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

    const { data, setData, post, transform, errors, processing } = useForm<ProfileForm>({
        _method: 'patch',
        name: auth.user.name,
        username: auth.user.username ?? '',
        email: auth.user.email,
        bio: auth.user.bio ?? '',
        avatar: null,
        banner: null,
        remove_banner: false,
    });

    useEffect(() => {
        return () => {
            if (avatarPreview?.startsWith('blob:')) URL.revokeObjectURL(avatarPreview);
        };
    }, [avatarPreview]);

    useEffect(() => {
        return () => {
            if (bannerPreview?.startsWith('blob:')) URL.revokeObjectURL(bannerPreview);
        };
    }, [bannerPreview]);

    useEffect(() => {
        return () => {
            if (cropSrc?.startsWith('blob:')) URL.revokeObjectURL(cropSrc);
        };
    }, [cropSrc]);

    const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setData('avatar', file);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handleBannerChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setCropSrc(URL.createObjectURL(file));
        if (bannerInputRef.current) bannerInputRef.current.value = '';
    };

    const handleBannerCropped = (croppedFile: File) => {
        setData((current) => ({ ...current, banner: croppedFile, remove_banner: false }));
        setBannerPreview(URL.createObjectURL(croppedFile));
        setCropSrc(null);
    };

    const removeBanner = () => {
        setData((current) => ({ ...current, banner: null, remove_banner: true }));
        setBannerPreview(null);
        if (bannerInputRef.current) bannerInputRef.current.value = '';
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        transform((current) => {
            const payload: Record<string, unknown> = {
                _method: 'patch',
                name: current.name,
                username: current.username,
                bio: current.bio,
                remove_banner: current.remove_banner ? '1' : '0',
            };

            if (current.avatar instanceof File) {
                payload.avatar = current.avatar;
            }
            if (current.banner instanceof File) {
                payload.banner = current.banner;
            }

            return payload as unknown as ProfileForm;
        });

        post('/settings/profile', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setData((current) => ({ ...current, avatar: null, banner: null, remove_banner: false }));
                if (fileInputRef.current) fileInputRef.current.value = '';
                if (bannerInputRef.current) bannerInputRef.current.value = '';
                toast({
                    title: 'Profil diperbarui',
                    description: 'Perubahan profil Anda berhasil disimpan.',
                    variant: 'success',
                });
            },
            onError: (formErrors) => {
                const firstError = Object.values(formErrors)[0];
                toast({
                    title: 'Gagal menyimpan profil',
                    description: typeof firstError === 'string' ? firstError : 'Periksa kembali data yang Anda masukkan.',
                    variant: 'destructive',
                });
            },
        });
    };

    return (
        <div className="bg-background text-foreground min-h-screen">
            <Head title="Edit Profil" />

            <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <Button asChild variant="ghost" size="icon" className="rounded-full" aria-label="Kembali ke profil">
                        <Link href="/profile">
                            <ArrowLeft className="size-4" />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight">Edit Profil</h1>
                        <p className="text-muted-foreground text-sm">Atur bagaimana Anda tampil di Rembug.</p>
                    </div>
                </div>

                <form onSubmit={submit} className="space-y-6">
                    <section className="overflow-hidden rounded-2xl">
                        {/* Banner */}
                        <div className="bg-muted relative h-36 w-full sm:h-48">
                            {bannerPreview && (
                                <img
                                    src={bannerPreview}
                                    alt="Pratinjau banner profil"
                                    className="h-full w-full object-cover"
                                />
                            )}

                            <div className="absolute top-3 right-3 flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => bannerInputRef.current?.click()}
                                    className="bg-background/85 hover:bg-background backdrop-blur-xs"
                                >
                                    <ImagePlus className="mr-1.5 size-3.5" />
                                    {bannerPreview ? 'Ganti banner' : 'Unggah banner'}
                                </Button>
                                {bannerPreview && (
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="icon"
                                        onClick={removeBanner}
                                        aria-label="Hapus banner"
                                        className="bg-background/85 text-destructive hover:bg-background size-8 backdrop-blur-xs"
                                    >
                                        <Trash2 className="size-3.5" />
                                    </Button>
                                )}
                            </div>

                            <input
                                ref={bannerInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleBannerChange}
                            />
                        </div>

                        <div className="space-y-5 px-5 pb-6 sm:px-6">
                            {/* Avatar */}
                            <div className="relative -mt-12 flex flex-wrap items-end justify-between gap-3 sm:-mt-14">
                                <div className="relative">
                                    <Avatar
                                        className="ring-card size-24 shadow-md ring-4 sm:size-28"
                                        onClick={() => avatarPreview && setLightbox({ src: avatarPreview, alt: 'Foto profil' })}
                                    >
                                        {avatarPreview && <AvatarImage src={avatarPreview} alt={data.name} className="cursor-pointer object-cover" />}
                                        <AvatarFallback className="text-xl font-semibold">{getInitials(data.name || 'U')}</AvatarFallback>
                                    </Avatar>
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        aria-label="Ganti foto profil"
                                        className="border-card bg-primary text-primary-foreground absolute right-0 bottom-0 grid size-8 place-items-center rounded-full border-2 shadow-sm transition-transform hover:scale-105"
                                    >
                                        <Camera className="size-4" />
                                    </button>
                                </div>

                                <div className="flex flex-col items-end gap-1 pt-2">
                                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                                        Ganti foto
                                    </Button>
                                    <p className="text-muted-foreground text-[11px]">Foto maks. 5MB · Banner maks. 8MB</p>
                                </div>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleAvatarChange}
                                />
                            </div>

                            {(errors.avatar || errors.banner) && (
                                <div className="space-y-1">
                                    <InputError message={errors.avatar} />
                                    <InputError message={errors.banner} />
                                </div>
                            )}

                            <div className="grid gap-1.5">
                                <Label htmlFor="name">Nama</Label>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    required
                                    autoComplete="name"
                                    placeholder="Nama lengkap"
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="username">Username</Label>
                                <div className="relative">
                                    <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm">
                                        @
                                    </span>
                                    <Input
                                        id="username"
                                        className="pl-7"
                                        value={data.username}
                                        onChange={(e) => setData('username', e.target.value.toLowerCase())}
                                        required
                                        minLength={3}
                                        maxLength={30}
                                        autoComplete="off"
                                        placeholder="username"
                                    />
                                </div>
                                <p className="text-muted-foreground text-xs">Alamat profil publik: /u/{data.username || 'username'}</p>
                                <InputError message={errors.username} />
                            </div>

                            <div className="grid gap-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="bio">Bio</Label>
                                    <span className="text-muted-foreground text-xs tabular-nums">
                                        {data.bio.length}/{BIO_MAX}
                                    </span>
                                </div>
                                <textarea
                                    id="bio"
                                    rows={3}
                                    maxLength={BIO_MAX}
                                    value={data.bio}
                                    onChange={(e) => setData('bio', e.target.value)}
                                    placeholder="Ceritakan sedikit tentang diri Anda"
                                    className="border-input placeholder:text-muted-foreground focus-visible:ring-ring flex w-full resize-none rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:ring-1 focus-visible:outline-none"
                                />
                                <InputError message={errors.bio} />
                            </div>
                        </div>
                    </section>

                    <section className="space-y-4 rounded-2xl p-5 sm:p-6">
                        <div>
                            <h2 className="text-base font-semibold">Informasi Akun</h2>
                            <p className="text-muted-foreground text-sm">Email digunakan untuk masuk dan notifikasi akun.</p>
                        </div>

                        <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-4">
                            <div className="flex-1 space-y-1">
                                <Label className="text-xs text-muted-foreground">Email saat ini</Label>
                                <p className="font-medium">{auth.user.email}</p>
                                {pendingEmail && (
                                    <p className="text-muted-foreground text-xs">
                                        Menunggu verifikasi: <span className="font-medium">{pendingEmail}</span>
                                    </p>
                                )}
                            </div>
                            <Button type="button" variant="outline" size="sm" onClick={() => setEmailDialogOpen(true)}>
                                <Mail className="mr-1.5 size-3.5" />
                                Ubah Email
                            </Button>
                        </div>

                        <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-4">
                            <div className="flex-1 space-y-1">
                                <Label className="text-xs text-muted-foreground">Kata sandi</Label>
                                <p className="text-muted-foreground text-sm">••••••••••••</p>
                            </div>
                            <Button type="button" variant="outline" size="sm" onClick={() => setPasswordDialogOpen(true)}>
                                <Lock className="mr-1.5 size-3.5" />
                                Ubah Kata Sandi
                            </Button>
                        </div>

                        {status && (
                            <div className="border-border bg-muted/50 rounded-xl border p-3 text-sm">
                                <p className="font-medium text-green-600">{status}</p>
                            </div>
                        )}
                    </section>

                    <div className="flex items-center justify-end gap-3">
                        <Button asChild type="button" variant="outline">
                            <Link href="/profile">Batal</Link>
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </Button>
                    </div>
                </form>

                <section className="border-border/60 border-t px-5 pt-6 sm:px-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                            <h2 className="text-sm font-medium">Hapus Akun</h2>
                            <p className="text-muted-foreground text-sm">
                                Hapus akun beserta seluruh thread, komentar, dan data Anda secara permanen.
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteDialogOpen(true)}
                            className="text-destructive border-border hover:bg-destructive/10 hover:text-destructive w-fit shrink-0"
                        >
                            <Trash className="mr-1.5 size-3.5" />
                            Hapus Akun
                        </Button>
                    </div>
                </section>
            </main>

            {lightbox && <ImageLightbox src={lightbox.src} alt={lightbox.alt} open={true} onClose={() => setLightbox(null)} />}

            <BannerCropDialog
                open={cropSrc !== null}
                imageSrc={cropSrc}
                onCancel={() => setCropSrc(null)}
                onCropComplete={handleBannerCropped}
            />

            <EmailUpdateDialog
                open={emailDialogOpen}
                onOpenChange={setEmailDialogOpen}
                currentEmail={auth.user.email}
                pendingEmail={pendingEmail || null}
                oldEmailVerified={oldEmailVerified}
            />

            <PasswordUpdateDialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen} />

            <DeleteAccountDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen} userEmail={auth.user.email} />
        </div>
    );
}
