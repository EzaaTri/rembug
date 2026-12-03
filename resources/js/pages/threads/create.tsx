import { Head, useForm, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormEventHandler, useRef, useState } from 'react';
import { ImageIcon, X, Plus, ArrowLeft } from 'lucide-react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { cn } from '@/lib/utils';

type Tag = { id: number; name: string; slug: string };

type Props = {
  tags: Tag[];
};

export default function Create({ tags }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');

  const { data, setData, post, processing, errors } = useForm({
    title: '',
    body: '',
    image: null as File | null,
    tags: [] as string[],
  });

  const submit: FormEventHandler = (e) => {
    e.preventDefault();
    post('/threads', {
      forceFormData: true,
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setData('image', file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setData('image', null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const addTag = (tagName: string) => {
    const trimmed = tagName.trim();
    if (trimmed && !data.tags.includes(trimmed)) {
      setData('tags', [...data.tags, trimmed]);
    }
    setTagInput('');
  };

  const removeTag = (tagToRemove: string) => {
    setData(
      'tags',
      data.tags.filter((t) => t !== tagToRemove),
    );
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  return (
    <WithSidebarLayout>
      <Head title="Buat Postingan" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-8 flex items-center justify-between">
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
              Buat Postingan
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Bagikan pemikiran, pertanyaan, atau topik menarik kepada komunitas.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-card p-6 shadow-sm sm:p-8">
          <form onSubmit={submit} className="space-y-6">
            <div>
              <Label htmlFor="title" className="mb-2 block text-sm font-semibold">
                Judul Postingan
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
                Isi Postingan
              </Label>
              <textarea
                id="body"
                placeholder="Tuliskan isi pembahasan atau pertanyaan secara lengkap di sini..."
                rows={10}
                className="flex min-h-[220px] w-full rounded-md border border-input bg-transparent px-3 py-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 leading-relaxed"
                value={data.body}
                onChange={(e) => setData('body', e.target.value)}
                required
              />
              {errors.body && <p className="text-destructive mt-1.5 text-xs font-medium">{errors.body}</p>}
            </div>

            {/* Tags Manual Input */}
            <div>
              <Label className="mb-2 block text-sm font-semibold">
                Tag / Topik
              </Label>
              <p className="text-muted-foreground mb-3 text-xs">
                Ketik tag lalu tekan Enter atau pilih dari tag yang tersedia di bawah.
              </p>
              
              <div className="flex gap-2 mb-3">
                <Input
                  type="text"
                  placeholder="Ketik tag baru (misal: javascript, tips, karir)..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  className="h-10 flex-1"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => addTag(tagInput)}
                  className="h-10 px-4"
                >
                  <Plus className="size-4 mr-1" />
                  Tambah
                </Button>
              </div>

              {/* Selected Tags */}
              {data.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3 p-3 rounded-lg border bg-muted/30">
                  {data.tags.map((tagName) => (
                    <span
                      key={tagName}
                      className="inline-flex items-center gap-1 rounded-full bg-primary text-primary-foreground px-3 py-1 text-xs font-medium"
                    >
                      #{tagName}
                      <button
                        type="button"
                        onClick={() => removeTag(tagName)}
                        className="hover:opacity-75 focus:outline-none"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Suggested Tags from DB */}
              {tags.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Tag Populer:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => {
                      const isSelected = data.tags.includes(tag.name);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              removeTag(tag.name);
                            } else {
                              addTag(tag.name);
                            }
                          }}
                          className={cn(
                            'rounded-full px-2.5 py-1 text-xs font-medium border transition-colors',
                            isSelected
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-muted text-muted-foreground border-border hover:bg-muted/80',
                          )}
                        >
                          #{tag.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {errors.tags && <p className="text-destructive mt-1.5 text-xs font-medium">{errors.tags}</p>}
            </div>

            {/* Image Upload Area */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Lampiran Gambar (Opsional)</Label>
              
              {previewUrl ? (
                <div className="relative mt-2 inline-block">
                  <img 
                    src={previewUrl} 
                    alt="Preview" 
                    className="max-h-72 rounded-lg border object-cover shadow-sm" 
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-destructive text-white shadow-md hover:bg-destructive/90 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 p-8 transition-colors hover:border-muted-foreground/50 hover:bg-muted/50"
                >
                  <ImageIcon className="mb-2 h-8 w-8 text-muted-foreground" />
                  <p className="text-sm font-medium text-muted-foreground">Klik untuk upload atau seret gambar ke sini</p>
                  <p className="mt-1 text-xs text-muted-foreground/70">PNG, JPG atau WEBP (Maks. 2MB)</p>
                </div>
              )}
              
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleImageChange}
              />
              {errors.image && <p className="text-destructive mt-1.5 text-xs font-medium">{errors.image}</p>}
            </div>

            <div className="flex items-center justify-between gap-3 border-t pt-6">
              <span className="text-xs text-muted-foreground">
                Pastikan postingan Anda mematuhi aturan komunitas.
              </span>
              <div className="flex gap-3">
                <Link href="/">
                  <Button type="button" variant="outline">
                    Batal
                  </Button>
                </Link>
                <Button type="submit" size="lg" disabled={processing}>
                  {processing ? 'Memproses...' : 'Publikasikan Postingan'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </WithSidebarLayout>
  );
}
