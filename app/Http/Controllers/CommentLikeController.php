<?php

namespace App\Http\Controllers;

use App\Events\CommentLikeUpdated;
use App\Models\Comment;
use App\Notifications\CommentLikeNotification;
use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class CommentLikeController extends Controller
{
    public function store(Request $request, Comment $comment): \Illuminate\Http\JsonResponse
    {
        $liked = $comment->likes()->where('user_id', $request->user()->id)->exists();

        if ($liked) {
            $comment->likes()->where('user_id', $request->user()->id)->delete();
            $likesCount = $comment->fresh()->likes()->count();
            $this->broadcastLikes((string) $comment->thread_id, (string) $comment->id, $likesCount);

            return response()->json(['liked' => false, 'likes_count' => $likesCount]);
        }

        $comment->likes()->create(['user_id' => $request->user()->id]);

        // Kirim notifikasi ke pemilik komentar
        $commentOwner = $comment->user;
        if ($commentOwner && $commentOwner->id !== $request->user()->id) {
            $commentOwner->notify(new CommentLikeNotification(
                $comment->thread->slug,
                $comment->thread->title,
                $request->user()->name
            ));
        }

        $likesCount = $comment->fresh()->likes()->count();
        $this->broadcastLikes((string) $comment->thread_id, (string) $comment->id, $likesCount);

        return response()->json(['liked' => true, 'likes_count' => $likesCount]);
    }

    public function destroy(Request $request, Comment $comment): \Illuminate\Http\JsonResponse
    {
        $comment->likes()->where('user_id', $request->user()->id)->delete();
        $likesCount = $comment->fresh()->likes()->count();
        $this->broadcastLikes((string) $comment->thread_id, (string) $comment->id, $likesCount);

        return response()->json(['liked' => false, 'likes_count' => $likesCount]);
    }

    private function broadcastLikes(string $threadId, string $commentId, int $likesCount): void
    {
        try {
            broadcast(new CommentLikeUpdated($threadId, $commentId, $likesCount));
        } catch (BroadcastException $e) {
            Log::warning('Broadcast like komentar gagal: '.$e->getMessage());
        }
    }
}
