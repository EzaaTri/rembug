<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\ContentDeletedByAdmin;
use App\Models\AdminActivityLog;
use App\Models\CommentReport;
use App\Models\Thread;
use App\Notifications\ContentDeletedByAdminNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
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
        $owner = $thread->user;
        $actor = $request->user();

        $commentIds = $thread->comments()->pluck('id');
        if ($commentIds->isNotEmpty()) {
            CommentReport::whereIn('comment_id', $commentIds)->delete();
        }
        $thread->reports()->delete();
        $thread->delete();

        // Kirim notifikasi dan email ke pemilik utas jika dihapus oleh admin/superadmin lain
        if ($owner && $owner->id !== $actor->id) {
            $owner->notify(new ContentDeletedByAdminNotification(
                'utas',
                $title,
                null,
                $actor->name,
            ));

            if ($owner->email) {
                try {
                    Mail::to($owner->email)->send(new ContentDeletedByAdmin(
                        $owner->name,
                        'utas',
                        $title,
                        $actor->name,
                    ));
                } catch (\Throwable $e) {
                    Log::warning('Gagal mengirim email penghapusan utas: '.$e->getMessage());
                }
            }
        }

        AdminActivityLog::record(
            $actor,
            'thread.delete',
            "Menghapus utas \"{$title}\".",
            'Thread',
            $id,
        );

        return back()->with('status', 'Utas berhasil dihapus.');
    }
}
