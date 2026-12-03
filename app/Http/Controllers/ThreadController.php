<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Thread;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ThreadController extends Controller
{
    public function index(Request $request): Response
    {
        $threads = Thread::query()
            ->with(['user:id,name,username', 'category:id,name,slug'])
            ->withCount('likes')
            ->when($request->user(), function ($query, $user) {
                $query->withExists(['likes as is_liked' => fn($q) => $q->where('user_id', $user->id)])
                    ->withExists(['bookmarks as is_bookmarked' => fn($q) => $q->where('user_id', $user->id)]);
            })
            ->when($request->query('category'), function ($query, $slug) {
                $query->whereHas('category', fn ($q) => $q->where('slug', $slug));
            })
            ->when($request->query('search'), function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'ILIKE', '%' . $search . '%')
                        ->orWhere('body', 'ILIKE', '%' . $search . '%');
                });
            })
            ->orderByDesc('is_pinned')
            ->orderByDesc('last_activity_at')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('threads/index', [
            'threads' => $threads,
            'categories' => Category::select('id', 'name', 'slug')
                ->withCount('threads')
                ->orderBy('sort_order')
                ->get(),
            'activeCategory' => $request->query('category'),
            'search' => $request->query('search'),
        ]);
    }

    public function profile(Request $request): Response
    {
        $user = $request->user()->loadCount(['threads', 'comments']);

        $threads = $user->threads()
            ->with('category:id,name,slug')
            ->latest('last_activity_at')
            ->limit(10)
            ->get();

        $stats = [
            'threads_count' => $user->threads_count,
            'comments_count' => $user->comments_count,
            'total_views' => $user->threads()->sum('views_count'),
        ];

        return Inertia::render('profile', [
            'threads' => $threads,
            'stats' => $stats,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('threads/create', [
            'categories' => Category::select('id', 'name', 'slug')->orderBy('sort_order')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category_id' => ['required', 'exists:categories,id'],
            'body' => ['required', 'string'],
            'image' => ['nullable', 'image', 'max:2048'],
        ]);

        $imageUrl = null;
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('threads', 'public');
            $imageUrl = Storage::url($path);
        }

        $thread = $request->user()->threads()->create([
            'title' => $validated['title'],
            'slug' => \Illuminate\Support\Str::slug($validated['title']) . '-' . \Illuminate\Support\Str::random(6),
            'category_id' => $validated['category_id'],
            'body' => $validated['body'],
            'image_url' => $imageUrl,
            'last_activity_at' => now(),
        ]);

        return redirect()->route('threads.show', $thread);
    }

    public function show(Thread $thread): Response
    {
        $thread->increment('views_count');

        $thread->load([
            'user:id,name,username,avatar',
            'category:id,name,slug',
        ]);

        $thread->loadCount('likes');
        $thread->loadExists(['likes as is_liked' => fn($q) => $q->where('user_id', request()->user()?->id)]);
        $thread->loadExists(['bookmarks as is_bookmarked' => fn($q) => $q->where('user_id', request()->user()?->id)]);

        $thread->load([
            'comments' => function ($query) {
                $query->whereNull('parent_id')
                    ->withCount('likes')
                    ->when(request()->user(), function ($q) {
                        $q->withExists(['likes as is_liked' => fn($sub) => $sub->where('user_id', request()->user()->id)]);
                    })
                    ->with([
                        'user:id,name,username,avatar',
                        'replies' => function ($replyQuery) {
                            $replyQuery->withCount('likes')
                                ->when(request()->user(), function ($q) {
                                    $q->withExists(['likes as is_liked' => fn($sub) => $sub->where('user_id', request()->user()->id)]);
                                })
                                ->with('user:id,name,username,avatar');
                        },
                        'replies.replies' => function ($replyQuery) {
                            $replyQuery->withCount('likes')
                                ->when(request()->user(), function ($q) {
                                    $q->withExists(['likes as is_liked' => fn($sub) => $sub->where('user_id', request()->user()->id)]);
                                })
                                ->with('user:id,name,username,avatar');
                        },
                    ])
                    ->orderBy('created_at', 'asc');
            },
        ]);

        return Inertia::render('threads/show', [
            'thread' => $thread,
        ]);
    }
}
