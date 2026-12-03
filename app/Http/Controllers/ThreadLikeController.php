<?php

namespace App\Http\Controllers;

use App\Models\Thread;
use App\Models\ThreadLike;
use App\Notifications\ThreadLikeNotification;
use Illuminate\Http\Request;

class ThreadLikeController extends Controller
{
    public function store(Request $request, Thread $thread): \Illuminate\Http\JsonResponse
    {
        $liked = $thread->likes()->where('user_id', $request->user()->id)->exists();

        if ($liked) {
            $thread->likes()->where('user_id', $request->user()->id)->delete();
            return response()->json(['liked' => false, 'likes_count' => $thread->fresh()->likes()->count()]);
        }

        $thread->likes()->create(['user_id' => $request->user()->id]);

        // Notify thread owner
        $threadOwner = $thread->user;
        if ($threadOwner && $threadOwner->id !== $request->user()->id) {
            $threadOwner->notify(new ThreadLikeNotification(
                $thread->slug,
                $thread->title,
                $request->user()->name
            ));
        }

        return response()->json(['liked' => true, 'likes_count' => $thread->fresh()->likes()->count()]);
    }

    public function destroy(Request $request, Thread $thread): \Illuminate\Http\JsonResponse
    {
        $thread->likes()->where('user_id', $request->user()->id)->delete();

        return response()->json(['liked' => false, 'likes_count' => $thread->fresh()->likes()->count()]);
    }
}
