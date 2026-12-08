import { Head, useForm, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { TagInput, type Tag } from '@/components/ui/tag-input';
import { ImageLightbox } from '@/components/ui/image-lightbox';
import { useToast } from '@/components/ui/toast';
import { FormEventHandler, useRef, useState, useEffect } from 'react';
import { ImageIcon, X, ArrowLeft, Save, Plus } from 'lucide-react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';

type ThreadImage = {
  id: string;
  image_url: string;
};

type Thread = {
  id: string;
  title: string;
  body: string;
  slug: string;
  image_url: string | null;
  tags: Tag[];
  images: ThreadImage[];
};

type Props = {
  thread: Thread;
  tags: Tag[];
};

type ImagePreview = {
  id: string;
  url: string;
  file?: File;
  existingId?: string;
};

export default function Edit({ thread, tags }: Props) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagePreviews, setImagePreviews] = useState<ImagePreview[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const autoSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittedRef = useRef(false);

  const { data, setData, post, processing, errors } = useForm({
    _method: 'PUT',
    title: thread.title,
    body: thread.body,
    images: [] as File[],
    deleted_images: [] as string[],
    tags: thread.tags.map((t) => t.name),
  });

  // Siapkan pratinjau dari gambar yang sudah ada
  useEffect(() => {
    const existing = thread.images.map(img => ({
      id: `existing-${img.id}`,
      url: img.image_url,
      existingId: img.id
    }));
    setImagePreviews(existing);
  }, [thread.images]);

  // Simpan otomatis ke localStorage dengan debounce
  useEffect(() => {
    if (submittedRef.current || processing) {
      return;
    }

    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    setAutoSaveStatus('saving');
    autoSaveTimeoutRef.current = setTimeout(() => {
      if (submittedRef.current) return;
      localStorage.setItem(
        `thread_draft_edit_${thread.slug}`,
        JSON.stringify({
          title: data.title,
          body: data.body,
          tags: data.tags,
        })
      );
      setAutoSaveStatus('saved');
      setTimeout(() => setAutoSaveStatus('idle'), 2000);
    }, 1000);

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [data, thread.slug, processing]);

  const submit: FormEventHandler = (e) => {
    e.preventDefault();
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
      autoSaveTimeoutRef.current = null;
    }

    // Gunakan POST dengan _method PUT karena keterbatasan FormData di Laravel
    post(`/threads/${thread.slug}`, {
      forceFormData: true,
      onSuccess: () => {
        submittedRef.current = true;
        if (autoSaveTimeoutRef.current) {
          clearTimeout(autoSaveTimeoutRef.current);
          autoSaveTimeoutRef.current = null;
        }
        localStorage.removeItem(`thread_draft_edit_${thread.slug}`);
        toast({
          title: 'Berhasil!',
          description: 'Utas berhasil diperbarui.',
          variant: 'success',
        });
      },
      onError: (errs) => {
        const firstErr = Object.values(errs)[0];
        toast({
          title: 'Gagal',
          description: Array.isArray(firstErr) ? firstErr[0] : String(firstErr),
          variant: 'destructive',
        });
      },
    });
  };

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles: File[] = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: 'Ukuran Terlalu Besar',
          description: `File ${file.name} melebihi batas maksimal 5MB.`,
          variant: 'destructive',
        });
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length > 0) {
      setData('images', [...data.images, ...validFiles]);
      const newPreviews = validFiles.map(file => ({
        id: Math.random().toString(36).substring(7),
        url: URL.createObjectURL(file),
        file
      }));
      setImagePreviews(prev => [...prev, ...newPreviews]);
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    const preview = imagePreviews[index];
    
    if (preview.existingId) {
      setData('deleted_images', [...data.deleted_images, preview.existingId]);
    } else if (preview.file) {
      const updatedFiles = data.images.filter(f => f !== preview.file);
      setData('images', updatedFiles);
    }

    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <WithSidebarLayout>
      <Head title="Edit Utas" />

      <main className="mx-auto w-full max-w-3xl flex-1 py-5 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <div className="mb-2">
            <Link
              href={`/threads/${thread.slug}`}
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              Kembali ke Utas
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Edit Utas
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Perbarui judul, isi, tag, atau gambar utas Anda.
          </p>
          <div className="text-right">
            {autoSaveStatus === 'saving' && (
              <p className="text-xs text-muted-foreground">Menyimpan...</p>
            )}
            {autoSaveStatus === 'saved' && (
              <p className="text-xs text-green-600 dark:text-green-400">✓ Tersimpan</p>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-card p-4 shadow-sm sm:p-8">
          <form onSubmit={submit} className="space-y-6">
            <div>
              <Label htmlFor="title" className="mb-2 block text-sm font-semibold">
                Judul Utas
              </Label>
              <Input
                id="title"
                type="text"
                placeholder="Contoh: Bagaimana cara terbaik belajar Tailwind CSS v4?"
                value={data.title}
                onChange={(e) => setData('title', e.target.value)}
                className="h-12 text-base font-medium"
                required
              />
              {errors.title && <p className="text-destructive mt-1.5 text-xs font-medium">{errors.title}</p>}
            </div>

            <div>
              <Label htmlFor="body" className="mb-2 block text-sm font-semibold">
                Isi Utas
              </Label>
              <RichTextEditor
              value={data.body}
              onChange={(html) => setData('body', html)}
              className="w-full"
            />
            {errors.body && <p className="text-destructive mt-1.5 text-xs font-medium">{errors.body}</p>}
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Lampiran Gambar</Label>
              
              <div className="flex flex-wrap gap-4 mt-2">
                {imagePreviews.map((preview, index) => (
                  <div 
                    key={preview.id} 
                    className="relative h-24 w-24 cursor-zoom-in group"
                    onClick={() => {
                      setLightboxSrc(preview.url);
                      setLightboxOpen(true);
                    }}
                  >
                    <img 
                      src={preview.url} 
                      alt="Preview" 
                      className="h-full w-full rounded-lg border object-cover shadow-sm transition-opacity hover:opacity-95" 
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeImage(index);
                      }}
                      className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-white shadow-md hover:bg-destructive/90 transition-colors"
                      title="Hapus gambar"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 p-2 transition-colors hover:border-muted-foreground/50 hover:bg-muted/50"
                >
                  <Plus className="h-6 w-6 text-muted-foreground" />
                </div>
              </div>

              <ImageLightbox
                src={lightboxSrc || ''}
                open={lightboxOpen}
                onClose={() => setLightboxOpen(false)}
              />
              
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                multiple
                onChange={handleImagesChange}
              />
              {errors.images && <p className="text-destructive mt-1.5 text-xs font-medium">{errors.images}</p>}
            </div>

            {/* Tags Input with Autocomplete */}
            <div>
              <Label className="mb-2 block text-sm font-semibold">Tag / Topik</Label>
              <p className="text-muted-foreground mb-3 text-xs">
                Ketik tag lalu tekan Enter atau pilih dari saran / tag populer.
              </p>
              <TagInput
                tags={data.tags}
                availableTags={tags}
                onChange={(newTags) => setData('tags', newTags)}
                error={errors.tags}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 border-t pt-6 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
              <Link href={`/threads/${thread.slug}`} className="w-full sm:w-auto">
                <Button type="button" variant="ghost" className="w-full sm:w-auto">
                  Batal
                </Button>
              </Link>
              <Button type="submit" disabled={processing} className="w-full gap-2 sm:w-auto">
                <Save className="size-4" />
                Simpan Perubahan
              </Button>
            </div>
          </form>
        </div>
      </main>
    </WithSidebarLayout>
  );
}
