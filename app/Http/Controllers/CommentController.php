<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Thread;
use App\Notifications\CommentPostedNotification;
use App\Notifications\CommentReplyNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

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
                ->withErrors(['body' => 'Thread ini telah dikunci dan tidak dapat menerima komentar.']);
        }

        $parentId = $validated['parent_id'] ?? null;

        // If replying, ensure the parent belongs to this thread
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

        // Update thread's last activity and comments count
        $thread->increment('comments_count');
        $thread->update(['last_activity_at' => now()]);

        // Send notification to thread owner
        $threadOwner = $thread->user;
        if ($threadOwner && $threadOwner->id !== $request->user()->id) {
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
        }

        return redirect()
            ->route('threads.show', $thread)
            ->with('success', 'Komentar berhasil dikirim!');
    }

    public function destroy(Request $request, Comment $comment): \Illuminate\Http\RedirectResponse
    {
        // Only allow deleting own comments
        if ($comment->user_id !== $request->user()->id) {
            abort(403);

        }

        $thread = $comment->thread;

        $comment->delete();

        $thread->decrement('comments_count');

        return redirect()
            ->route('threads.show', $thread)
            ->with('success', 'Komentar berhasil dihapus!');
    }

    public function update(Request $request, Comment $comment): \Illuminate\Http\RedirectResponse
    {
        // Only allow editing own comments
        if ($comment->user_id !== $request->user()->id) {
            abort(403);
        }

        $validated = $request->validate([
            'body' => ['required', 'string'],
        ]);

        $comment->update([
            'body' => $validated['body'],
        ]);

        return redirect()
            ->route('threads.show', $comment->thread)
            ->with('success', 'Komentar berhasil diperbarui!');
    }
}
