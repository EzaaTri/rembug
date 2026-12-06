<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Comment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
        $author = $comment->user?->username ?? 'pengguna';
        $id = (string) $comment->id;

        $comment->delete();

        if ($thread && $thread->comments_count > 0) {
            $thread->decrement('comments_count');
        }

        AdminActivityLog::record(
            $request->user(),
            'comment.delete',
            "Menghapus komentar dari @{$author}.",
            'Comment',
            $id,
        );

        return back()->with('status', 'Komentar berhasil dihapus.');
    }
}
