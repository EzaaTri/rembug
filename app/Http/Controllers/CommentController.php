<?php

namespace App\Http\Controllers;

use App\Events\CommentCreated;
use App\Events\CommentDeleted;
use App\Events\CommentUpdated;
use App\Models\Comment;
use App\Models\Thread;
use App\Models\User;
use App\Notifications\CommentPostedNotification;
use App\Notifications\CommentReplyNotification;
use App\Notifications\UserMentionedNotification;
use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CommentController extends Controller
{
    public function store(Request $request, Thread $thread): \Illuminate\Http\RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string'],
            'parent_id' => ['nullable', 'exists:comments,id'],
        ]);

        if ($thread->is_locked) {
            return redirect()
                ->back()
                ->withErrors(['body' => 'Utas ini telah dikunci dan tidak dapat menerima komentar.']);
        }

        $parentId = $validated['parent_id'] ?? null;

        // Pastikan komentar induk milik utas ini saat membalas
        if ($parentId) {
            $parentComment = Comment::query()
                ->where('thread_id', $thread->id)
                ->where('id', $parentId)
                ->first();

            if (!$parentComment) {
                return redirect()
                    ->back()
                    ->withErrors(['body' => 'Balasan tidak ditemukan.']);
            }
        }

        $comment = $thread->comments()->create([
            'user_id' => $request->user()->id,
            'parent_id' => $parentId,
            'body' => $validated['body'],
        ]);

        // Perbarui jumlah komentar dan waktu aktivitas terakhir utas
        $thread->increment('comments_count');
        $thread->update(['last_activity_at' => now()]);
        $thread->refresh();

        try {
            broadcast(new CommentCreated($comment, (int) $thread->comments_count));
        } catch (BroadcastException $e) {
            Log::warning('Broadcast komentar baru gagal: '.$e->getMessage());
        }

        $notifiedUserIds = [$request->user()->id];

        // Kirim notifikasi ke pemilik komentar induk saat dibalas
        if ($parentId && isset($parentComment)) {
            $parentOwner = $parentComment->user;
            if ($parentOwner && !in_array($parentOwner->id, $notifiedUserIds, true)) {
                $parentOwner->notify(new CommentReplyNotification(
                    $thread->slug,
                    $thread->title,
                    $request->user()->name
                ));
                $notifiedUserIds[] = $parentOwner->id;
            }
        }

        // Kirim notifikasi ke pemilik utas
        $threadOwner = $thread->user;
        if ($threadOwner && !in_array($threadOwner->id, $notifiedUserIds, true)) {
            if ($parentId) {
                $threadOwner->notify(new CommentReplyNotification(
                    $thread->slug,
                    $thread->title,
                    $request->user()->name
                ));
            } else {
                $threadOwner->notify(new CommentPostedNotification(
                    $thread->slug,
                    $thread->title,
                    $request->user()->name
                ));
            }
            $notifiedUserIds[] = $threadOwner->id;
        }

        // Kirim notifikasi ke pengguna yang di-mention (@username) tanpa duplikasi
        if (preg_match_all('/(?<!\w)@([a-zA-Z0-9_.-]{2,30})/', $validated['body'], $matches)) {
            $usernames = array_unique(array_map('strtolower', $matches[1]));
            $mentionedUsers = User::query()
                ->whereIn(DB::raw('LOWER(username)'), $usernames)
                ->whereNotIn('id', $notifiedUserIds)
                ->limit(10)
                ->get();

            foreach ($mentionedUsers as $mentionedUser) {
                $mentionedUser->notify(new UserMentionedNotification(
                    $thread->slug,
                    $thread->title,
                    $request->user()->name
                ));
                $notifiedUserIds[] = $mentionedUser->id;
            }
        }

        return redirect()
            ->route('threads.show', $thread)
            ->with('success', 'Komentar berhasil dikirim!');
    }

    public function destroy(Request $request, Comment $comment): \Illuminate\Http\RedirectResponse
    {
        // Hanya izinkan menghapus komentar milik sendiri
        if ($comment->user_id !== $request->user()->id) {
            abort(403);

        }

        $thread = $comment->thread;
        $commentId = (string) $comment->id;
        $threadId = (string) $thread->id;

        $comment->delete();

        $thread->decrement('comments_count');
        $thread->refresh();

        try {
            broadcast(new CommentDeleted($threadId, $commentId, max(0, (int) $thread->comments_count)));
        } catch (BroadcastException $e) {
            Log::warning('Broadcast hapus komentar gagal: '.$e->getMessage());
        }

        return redirect()
            ->route('threads.show', $thread)
            ->with('success', 'Komentar berhasil dihapus!');
    }

    public function update(Request $request, Comment $comment)
    {
        // Hanya izinkan mengedit komentar milik sendiri
        if ($comment->user_id !== $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'body' => ['required', 'string'],
        ]);

        $comment->update([
            'body' => $validated['body'],
        ]);

        try {
            broadcast(new CommentUpdated($comment));
        } catch (BroadcastException $e) {
            Log::warning('Broadcast edit komentar gagal: '.$e->getMessage());
        }

        if ($request->expectsJson()) {
            return response()->json(['comment' => $comment]);
        }

        return redirect()
            ->route('threads.show', $comment->thread)
            ->with('success', 'Komentar berhasil diperbarui!');
    }
}
