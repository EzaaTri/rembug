<?php

namespace App\Http\Controllers;

use App\Models\Thread;
use App\Models\ThreadBookmark;
use App\Notifications\ThreadBookmarkNotification;
use Illuminate\Http\Request;

class ThreadBookmarkController extends Controller
{
    public function store(Request $request, Thread $thread): \Illuminate\Http\JsonResponse
    {
        $bookmarked = $thread->bookmarks()->where('user_id', $request->user()->id)->exists();

        if ($bookmarked) {
            $thread->bookmarks()->where('user_id', $request->user()->id)->delete();
            return response()->json(['bookmarked' => false]);
        }

        $thread->bookmarks()->create(['user_id' => $request->user()->id]);

        // Kirim notifikasi ke pemilik utas
        $threadOwner = $thread->user;
        if ($threadOwner && $threadOwner->id !== $request->user()->id) {
            $threadOwner->notify(new ThreadBookmarkNotification(
                $thread->slug,
                $thread->title,
                $request->user()->name
            ));
        }

        return response()->json(['bookmarked' => true]);
    }

    public function destroy(Request $request, Thread $thread): \Illuminate\Http\JsonResponse
    {
        $thread->bookmarks()->where('user_id', $request->user()->id)->delete();

        return response()->json(['bookmarked' => false]);
    }
}
