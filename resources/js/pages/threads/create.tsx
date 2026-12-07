import { Head, useForm, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { TagInput, type Tag } from '@/components/ui/tag-input';
import { ImageLightbox } from '@/components/ui/image-lightbox';
import { useToast } from '@/components/ui/toast';
import { FormEventHandler, useRef, useState, useEffect } from 'react';
import { ImageIcon, X, ArrowLeft, Plus } from 'lucide-react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';

type Props = {
  tags: Tag[];
};

type ImagePreview = {
  id: string;
  url: string;
  file?: File;
};

export default function Create({ tags }: Props) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagePreviews, setImagePreviews] = useState<ImagePreview[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const autoSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data, setData, post, processing, errors } = useForm({
    title: '',
    body: '',
    images: [] as File[],
    tags: [] as string[],
  });

  // Muat draf dari localStorage saat halaman dibuka
  useEffect(() => {
    const draft = localStorage.getItem('thread_draft_create');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setData({
          title: parsed.title || '',
          body: parsed.body || '',
          images: [],
          tags: parsed.tags || [],
        });
      } catch (e) {
        console.error('Failed to parse draft:', e);
      }
    }
  }, []);

  // Simpan otomatis ke localStorage dengan debounce
  useEffect(() => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    setAutoSaveStatus('saving');
    autoSaveTimeoutRef.current = setTimeout(() => {
      localStorage.setItem(
        'thread_draft_create',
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
  }, [data]);

  const submit: FormEventHandler = (e) => {
    e.preventDefault();
    post('/threads', {
      forceFormData: true,
      onSuccess: () => {
        localStorage.removeItem('thread_draft_create');
        toast({
          title: 'Berhasil!',
          description: 'Utas berhasil dipublikasikan.',
          variant: 'success',
        });
      },
      onError: (errs) => {
        const firstErr = Object.values(errs)[0] || 'Terjadi kesalahan saat mempublikasikan.';
        toast({
          title: 'Gagal',
          description: Array.isArray(firstErr) ? firstErr[0] : String(firstErr),
          variant: 'destructive',
        });
      },
    });
  };

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [] );
    if (files.length === 0) return;

    // Validasi ukuran maksimal 2MB per gambar
    const validFiles: File[] = [];
    for (const file of files) {
      if (file.size > 2 * 1024 * 1024) {
        toast({
          title: 'Ukuran Terlalu Besar',
          description: `File ${file.name} melebihi batas maksimal 2MB.`,
          variant: 'destructive',
        });
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length > 0) {
      const newImages = [...data.images, ...validFiles];
      setData('images', newImages);

      const newPreviews = validFiles.map((file) => ({
        id: Math.random().toString(36).substring(7),
        url: URL.createObjectURL(file),
        file,
      }));
      setImagePreviews((prev) => [...prev, ...newPreviews]);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    const updatedImages = data.images.filter((_, i) => i !== index);
    const updatedPreviews = imagePreviews.filter((_, i) => i !== index);
    setData('images', updatedImages);
    setImagePreviews(updatedPreviews);
  };

  return (
    <WithSidebarLayout>
      <Head title="Buat Utas" />

      <main className="mx-auto w-full max-w-3xl flex-1 py-5 sm:py-8">
        <div className="mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2">
              <Link
                href="/"
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                Kembali ke Beranda
              </Link>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Buat Utas
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Bagikan pemikiran, pertanyaan, atau topik menarik kepada komunitas.
            </p>
          </div>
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

            {/* Tags Input with Autocomplete */}
            <div>
              <Label className="mb-2 block text-sm font-semibold">
                Tag / Topik
              </Label>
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

            {/* Image Upload Area */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Lampiran Gambar</Label>
              
              <div className="flex flex-wrap gap-4 mt-2">
                {imagePreviews.map((preview, index) => (
                  <div key={preview.id} className="relative h-24 w-24">
                    <img 
                      src={preview.url} 
                      alt="Preview" 
                      className="h-full w-full rounded-lg border object-cover shadow-sm" 
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-white shadow-md hover:bg-destructive/90 transition-colors"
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

            <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-muted-foreground">
                Pastikan utas Anda mematuhi aturan komunitas.
              </span>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:gap-3">
                <Link href="/" className="w-full sm:w-auto">
                  <Button type="button" variant="outline" className="w-full sm:w-auto">
                    Batal
                  </Button>
                </Link>
                <Button type="submit" size="lg" disabled={processing} className="w-full sm:w-auto">
                  {processing ? 'Memproses...' : 'Publikasikan Utas'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </WithSidebarLayout>
  );
}
