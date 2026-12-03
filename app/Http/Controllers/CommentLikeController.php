<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\CommentLike;
use App\Notifications\CommentLikeNotification;
use Illuminate\Http\Request;

class CommentLikeController extends Controller
{
    public function store(Request $request, Comment $comment): \Illuminate\Http\JsonResponse
    {
        $liked = $comment->likes()->where('user_id', $request->user()->id)->exists();

        if ($liked) {
            $comment->likes()->where('user_id', $request->user()->id)->delete();
            return response()->json(['liked' => false, 'likes_count' => $comment->fresh()->likes()->count()]);
        }

        $comment->likes()->create(['user_id' => $request->user()->id]);

        // Notify comment owner
        $commentOwner = $comment->user;
        if ($commentOwner && $commentOwner->id !== $request->user()->id) {
            $commentOwner->notify(new CommentLikeNotification(
                $comment->thread->slug,
                $comment->thread->title,
                $request->user()->name
            ));
        }

        return response()->json(['liked' => true, 'likes_count' => $comment->fresh()->likes()->count()]);
    }

    public function destroy(Request $request, Comment $comment): \Illuminate\Http\JsonResponse
    {
        $comment->likes()->where('user_id', $request->user()->id)->delete();

        return response()->json(['liked' => false, 'likes_count' => $comment->fresh()->likes()->count()]);
    }
}
