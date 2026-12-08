<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\ContentDeletedByAdmin;
use App\Models\AdminActivityLog;
use App\Models\Comment;
use App\Notifications\ContentDeletedByAdminNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminCommentController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $comments = Comment::with([
            'user:id,name,username,avatar',
            'thread:id,title,slug',
        ])
            ->when($search !== '', function ($query) use ($search) {
                $needle = '%'.mb_strtolower($search).'%';
                $query->where(function ($q) use ($needle) {
                    $q->whereRaw('LOWER(body) LIKE ?', [$needle])
                        ->orWhereHas('user', fn ($u) => $u->whereRaw('LOWER(name) LIKE ? OR LOWER(username) LIKE ?', [$needle, $needle]))
                        ->orWhereHas('thread', fn ($t) => $t->whereRaw('LOWER(title) LIKE ?', [$needle]));
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('admin/comments', [
            'comments' => $comments,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function destroy(Request $request, Comment $comment): RedirectResponse
    {
        $thread = $comment->thread;
        $owner = $comment->user;
        $author = $owner?->username ?? 'pengguna';
        $id = (string) $comment->id;
        $actor = $request->user();
        $excerpt = Str::limit(trim(preg_replace('/\s+/', ' ', strip_tags((string) $comment->body)) ?? ''), 160);
        $threadTitle = $thread?->title ?? 'Utas';
        $threadSlug = $thread?->slug;

        $comment->deleteCascade();

        // Kirim notifikasi dan email ke pemilik komentar jika dihapus oleh admin/superadmin lain
        if ($owner && $owner->id !== $actor->id) {
            $owner->notify(new ContentDeletedByAdminNotification(
                'komentar',
                $threadTitle,
                $threadSlug,
                $actor->name,
            ));

            if ($owner->email) {
                try {
                    Mail::to($owner->email)->send(new ContentDeletedByAdmin(
                        $owner->name,
                        'komentar',
                        $threadTitle,
                        $actor->name,
                        $excerpt !== '' ? $excerpt : null,
                    ));
                } catch (\Throwable $e) {
                    Log::warning('Gagal mengirim email penghapusan komentar: '.$e->getMessage());
                }
            }
        }

        AdminActivityLog::record(
            $actor,
            'comment.delete',
            "Menghapus komentar dari @{$author}.",
            'Comment',
            $id,
        );

        return back()->with('status', 'Komentar berhasil dihapus.');
    }
}
