<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Tag;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminTagController extends Controller
{
    public function index(): Response
    {
        $tags = Tag::withCount('threads')
            ->orderByDesc('threads_count')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'created_at']);

        return Inertia::render('admin/tags', [
            'tags' => $tags,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50'],
        ], [
            'name.required' => 'Nama tag wajib diisi.',
            'name.max' => 'Nama tag maksimal 50 karakter.',
        ]);

        $slug = Str::slug($validated['name']);

        if ($slug === '' || Tag::where('slug', $slug)->exists()) {
            return back()->withErrors([
                'name' => 'Tag sudah ada atau nama tidak valid.',
            ]);
        }

        $tag = Tag::create([
            'name' => trim($validated['name']),
            'slug' => $slug,
        ]);
        Cache::forget('sidebar_tags');

        AdminActivityLog::record(
            $request->user(),
            'tag.create',
            "Menambahkan tag #{$tag->name}.",
            'Tag',
            (string) $tag->id,
        );

        return back()->with('status', 'Tag baru berhasil ditambahkan.');
    }

    public function update(Request $request, Tag $tag): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50'],
        ], [
            'name.required' => 'Nama tag wajib diisi.',
            'name.max' => 'Nama tag maksimal 50 karakter.',
        ]);

        $slug = Str::slug($validated['name']);

        if ($slug === '' || Tag::where('slug', $slug)->where('id', '!=', $tag->id)->exists()) {
            return back()->withErrors([
                'edit_name' => 'Tag dengan nama tersebut sudah ada atau tidak valid.',
            ]);
        }

        $oldName = $tag->name;
        $tag->update([
            'name' => trim($validated['name']),
            'slug' => $slug,
        ]);
        Cache::forget('sidebar_tags');

        AdminActivityLog::record(
            $request->user(),
            'tag.update',
            "Mengubah nama tag #{$oldName} menjadi #{$tag->name}.",
            'Tag',
            (string) $tag->id,
        );

        return back()->with('status', 'Tag berhasil diperbarui.');
    }

    public function destroy(Request $request, Tag $tag): RedirectResponse
    {
        $name = $tag->name;
        $id = (string) $tag->id;
        $tag->delete();
        Cache::forget('sidebar_tags');

        AdminActivityLog::record(
            $request->user(),
            'tag.delete',
            "Menghapus tag #{$name}.",
            'Tag',
            $id,
        );

        return back()->with('status', 'Tag berhasil dihapus.');
    }
}
