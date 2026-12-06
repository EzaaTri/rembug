<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Thread;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminThreadController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $threads = Thread::with(['user:id,name,username,avatar', 'tags:id,name,slug'])
            ->withCount('comments')
            ->when($search !== '', function ($query) use ($search) {
                $needle = '%'.mb_strtolower($search).'%';
                $query->where(function ($q) use ($needle) {
                    $q->whereRaw('LOWER(title) LIKE ?', [$needle])
                        ->orWhereHas('user', fn ($u) => $u->whereRaw('LOWER(name) LIKE ? OR LOWER(username) LIKE ?', [$needle, $needle]));
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('admin/threads', [
            'threads' => $threads,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function togglePin(Request $request, Thread $thread): RedirectResponse
    {
        $nextPinned = ! $thread->is_pinned;
        $thread->update(['is_pinned' => $nextPinned]);

        AdminActivityLog::record(
            $request->user(),
            $nextPinned ? 'thread.pin' : 'thread.unpin',
            ($nextPinned ? 'Menyematkan' : 'Melepas sematan')." utas \"{$thread->title}\".",
            'Thread',
            (string) $thread->id,
        );

        return back()->with('status', $nextPinned ? 'Utas berhasil disematkan.' : 'Sematan utas berhasil dilepas.');
    }

    public function toggleLock(Request $request, Thread $thread): RedirectResponse
    {
        $nextLocked = ! $thread->is_locked;
        $thread->update(['is_locked' => $nextLocked]);

        AdminActivityLog::record(
            $request->user(),
            $nextLocked ? 'thread.lock' : 'thread.unlock',
            ($nextLocked ? 'Mengunci' : 'Membuka kunci')." utas \"{$thread->title}\".",
            'Thread',
            (string) $thread->id,
        );

        return back()->with('status', $nextLocked ? 'Utas berhasil dikunci.' : 'Kunci utas berhasil dibuka.');
    }

    public function destroy(Request $request, Thread $thread): RedirectResponse
    {
        $title = $thread->title;
        $id = (string) $thread->id;
        $thread->delete();

        AdminActivityLog::record(
            $request->user(),
            'thread.delete',
            "Menghapus utas \"{$title}\".",
            'Thread',
            $id,
        );

        return back()->with('status', 'Utas berhasil dihapus.');
    }
}
