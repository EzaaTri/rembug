import { Head, useForm, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { FormEventHandler, useRef, useState } from 'react';
import { ImageIcon, X, Plus, ArrowLeft, Save } from 'lucide-react';
import WithSidebarLayout from '@/layouts/app/with-sidebar-layout';
import { cn } from '@/lib/utils';

type Tag = { id: number; name: string; slug: string };
type Thread = {
  id: number;
  title: string;
  body: string;
  slug: string;
  image_url: string | null;
  tags: Tag[];
};

type Props = {
  thread: Thread;
  tags: Tag[];
};

export default function Edit({ thread, tags }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(thread.image_url);
  const [tagInput, setTagInput] = useState('');

  const { data, setData, put, processing, errors } = useForm({
    title: thread.title,
    body: thread.body,
    image: null as File | null,
    tags: thread.tags.map((t) => t.name),
  });

  const submit: FormEventHandler = (e) => {
    e.preventDefault();
    put(`/threads/${thread.slug}`, {
      forceFormData: data.image instanceof File,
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
      <Head title="Edit Postingan" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-8">
          <div className="mb-2">
            <Link
              href={`/threads/${thread.slug}`}
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              Kembali ke Postingan
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Edit Postingan
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Perbarui judul, isi, tag, atau gambar postingan Anda.
          </p>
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
              <RichTextEditor
              value={data.body}
              onChange={(html) => setData('body', html)}
              className="w-full"
            />
            {errors.body && <p className="text-destructive mt-1.5 text-xs font-medium">{errors.body}</p>}
            </div>

            {/* Image Upload */}
            <div>
              <Label className="mb-2 block text-sm font-semibold">Gambar (Opsional)</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
              {previewUrl ? (
                <div className="relative">
                  <img
                    src={previewUrl}
                    alt="Preview gambar"
                    className="max-h-64 w-full rounded-lg border border-border object-cover"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-2 right-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
                    title="Hapus gambar"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-input bg-muted/30 text-muted-foreground transition-colors hover:bg-muted/50"
                >
                  <ImageIcon className="size-6" />
                  <span className="text-sm font-medium">Klik untuk pilih gambar</span>
                  <span className="text-xs">Maks. 2MB · JPG, PNG, WEBP</span>
                </button>
              )}
              {errors.image && <p className="text-destructive mt-1.5 text-xs font-medium">{errors.image}</p>}
            </div>

            {/* Tags Manual Input */}
            <div>
              <Label className="mb-2 block text-sm font-semibold">Tag / Topik</Label>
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
                            'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                            isSelected
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border bg-background hover:bg-muted',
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

            <div className="flex items-center justify-end gap-3 border-t pt-6">
              <Link href={`/threads/${thread.slug}`}>
                <Button type="button" variant="ghost">
                  Batal
                </Button>
              </Link>
              <Button type="submit" disabled={processing} className="gap-2">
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
