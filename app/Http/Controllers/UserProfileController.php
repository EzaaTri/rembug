<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserProfileController extends Controller
{
    private const TABS = ['posts', 'comments', 'likes', 'bookmarks'];

    // Profil pengguna yang sedang login
    public function me(Request $request): Response
    {
        return $this->render($request, $request->user());
    }

    // Pencarian pengguna aktif untuk autocomplete @username
    public function apiSearch(Request $request)
    {
        $q = trim((string) $request->query('q', ''));
        $lowerQ = mb_strtolower($q);

        $users = User::query()
            ->whereNull('banned_at')
            ->when($q !== '', function ($query) use ($lowerQ) {
                $like = '%'.$lowerQ.'%';
                $query->where(function ($sub) use ($like) {
                    $sub->whereRaw('LOWER(username) LIKE ?', [$like])
                        ->orWhereRaw('LOWER(name) LIKE ?', [$like]);
                });
            })
            ->select(['id', 'name', 'username', 'avatar'])
            ->orderByRaw(
                $q !== '' ? 'CASE WHEN LOWER(username) LIKE ? THEN 0 ELSE 1 END, name ASC' : 'name ASC',
                $q !== '' ? [$lowerQ.'%'] : []
            )
            ->limit(8)
            ->get();

        return response()->json(['data' => $users]);
    }

    // Profil publik pengguna berdasarkan username
    public function show(Request $request, string $key): Response
    {
        $user = User::query()
            ->where('username', $key)
            ->firstOrFail();

        return $this->render($request, $user);
    }

    private function render(Request $request, User $user): Response
    {
        $viewer = $request->user();
        $isOwner = $viewer && $viewer->id === $user->id;

        $tab = $request->query('tab', 'posts');
        if (! in_array($tab, self::TABS, true) || (! $isOwner && in_array($tab, ['likes', 'bookmarks'], true))) {
            $tab = 'posts';
        }

        $user->loadCount(['threads', 'comments', 'likedThreads', 'bookmarkedThreads']);

        $threadQuery = fn ($query) => $query
            ->with(['tags:id,name,slug', 'user:id,name,username,avatar'])
            ->withCount('comments');

        $threads = null;
        $comments = null;

        if ($tab === 'posts') {
            $threads = $threadQuery($user->threads())
                ->latest('last_activity_at')
                ->paginate(10)
                ->withQueryString();
        } elseif ($tab === 'likes') {
            $threads = $threadQuery($user->likedThreads())
                ->latest('thread_likes.created_at')
                ->paginate(10)
                ->withQueryString();
        } elseif ($tab === 'bookmarks') {
            $threads = $threadQuery($user->bookmarkedThreads())
                ->latest('thread_bookmarks.created_at')
                ->paginate(10)
                ->withQueryString();
        } else {
            $comments = Comment::query()
                ->where('user_id', $user->id)
                ->whereHas('thread')
                ->with('thread:id,title,slug')
                ->latest()
                ->paginate(10)
                ->withQueryString();
        }

        $memberSince = $user->created_at->locale('id')->translatedFormat('F Y');

        return Inertia::render('profile', [
            'user' => $user->only(['id', 'name', 'username', 'avatar', 'banner', 'bio', 'created_at']),
            'is_owner' => $isOwner,
            'tab' => $tab,
            'counts' => [
                'posts' => $user->threads_count,
                'comments' => $user->comments_count,
                'likes' => $isOwner ? $user->liked_threads_count : null,
                'bookmarks' => $isOwner ? $user->bookmarked_threads_count : null,
            ],
            'member_since' => $memberSince,
            'threads' => $threads,
            'comments' => $comments,
        ]);
    }
}
