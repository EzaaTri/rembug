<?php

namespace App\Http\Controllers;

use App\Events\ThreadLikeUpdated;
use App\Models\Thread;
use App\Notifications\ThreadLikeNotification;
use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ThreadLikeController extends Controller
{
    public function store(Request $request, Thread $thread): \Illuminate\Http\JsonResponse
    {
        $liked = $thread->likes()->where('user_id', $request->user()->id)->exists();

        if ($liked) {
            $thread->likes()->where('user_id', $request->user()->id)->delete();
            $likesCount = $thread->fresh()->likes()->count();
            $this->broadcastLikes($thread->id, $likesCount);

            return response()->json(['liked' => false, 'likes_count' => $likesCount]);
        }

        $thread->likes()->create(['user_id' => $request->user()->id]);

        // Kirim notifikasi ke pemilik utas
        $threadOwner = $thread->user;
        if ($threadOwner && $threadOwner->id !== $request->user()->id) {
            $threadOwner->notify(new ThreadLikeNotification(
                $thread->slug,
                $thread->title,
                $request->user()->name
            ));
        }

        $likesCount = $thread->fresh()->likes()->count();
        $this->broadcastLikes($thread->id, $likesCount);

        return response()->json(['liked' => true, 'likes_count' => $likesCount]);
    }

    public function destroy(Request $request, Thread $thread): \Illuminate\Http\JsonResponse
    {
        $thread->likes()->where('user_id', $request->user()->id)->delete();
        $likesCount = $thread->fresh()->likes()->count();
        $this->broadcastLikes($thread->id, $likesCount);

        return response()->json(['liked' => false, 'likes_count' => $likesCount]);
    }

    private function broadcastLikes(string $threadId, int $likesCount): void
    {
        try {
            broadcast(new ThreadLikeUpdated($threadId, $likesCount));
        } catch (BroadcastException $e) {
            Log::warning('Broadcast like utas gagal: '.$e->getMessage());
        }
    }
}
