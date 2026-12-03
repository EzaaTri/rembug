import { Head, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ThreadHeader } from '@/components/threads/ThreadHeader';
import { FormEventHandler, useRef, useState } from 'react';
import { ImageIcon, X } from 'lucide-react';

type Category = { id: number; name: string; slug: string };

type Props = {
  categories: Category[];
};

export default function Create({ categories }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const { data, setData, post, processing, errors } = useForm({
    title: '',
    category_id: '',
    body: '',
    image: null as File | null,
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

  return (
    <>
      <Head title="Buat Postingan — Rembug" />

      <div className="bg-background text-foreground flex min-h-screen flex-col">
        <ThreadHeader />

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
          <form onSubmit={submit}>
            <div className="space-y-6">
              <div>
                <Label htmlFor="title" className="mb-2 block text-sm font-medium">
                  Judul Postingan
                </Label>
                <Input
                  id="title"
                  type="text"
                  placeholder="Tulis judul yang jelas dan informatif..."
                  value={data.title}
                  onChange={(e) => setData('title', e.target.value)}
                  className="h-12 text-lg"
                  required
                />
                {errors.title && <p className="text-destructive mt-2 text-sm">{errors.title}</p>}
              </div>

              <div>
                <Label htmlFor="category_id" className="mb-2 block text-sm font-medium">
                  Kategori
                </Label>
                <Select
                  value={data.category_id}
                  onValueChange={(value) => setData('category_id', value)}
                  required
                >
                  <SelectTrigger id="category_id" className="h-11">
                    <SelectValue placeholder="Pilih kategori yang sesuai" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={String(category.id)}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category_id && <p className="text-destructive mt-2 text-sm">{errors.category_id}</p>}
              </div>

              <div>
                <Label htmlFor="body" className="mb-2 block text-sm font-medium">
                  Isi Postingan
                </Label>
                <textarea
                  id="body"
                  placeholder="Bagikan detail lengkap tentang topik yang ingin Anda bahas..."
                  rows={8}
                  className="flex min-h-[200px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={data.body}
                  onChange={(e) => setData('body', e.target.value)}
                  required
                />
                {errors.body && <p className="text-destructive mt-2 text-sm">{errors.body}</p>}
              </div>

              {/* Image Upload Area */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Tambah Foto (Opsional)</Label>
                
                {previewUrl ? (
                  <div className="relative mt-2 inline-block">
                    <img 
                      src={previewUrl} 
                      alt="Preview" 
                      className="max-h-64 rounded-lg border object-cover" 
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-white shadow-sm hover:bg-destructive/90"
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
                    <p className="text-sm text-muted-foreground">Klik untuk upload atau tarik foto ke sini</p>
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
                {errors.image && <p className="text-destructive mt-1 text-sm">{errors.image}</p>}
              </div>

              <div className="flex items-center justify-between gap-3 border-t pt-4">
                <span className="text-xs text-muted-foreground">
                  Postingan yang tidak sesuai aturan dapat dihapus.
                </span>
                <Button type="submit" size="lg" disabled={processing}>
                  {processing ? 'Memproses...' : 'Publikasikan Postingan'}
                </Button>
              </div>
            </div>
          </form>
        </main>
      </div>
    </>
  );
}
