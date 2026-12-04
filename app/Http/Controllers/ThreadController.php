<?php

namespace App\Http\Controllers;

use App\Models\Thread;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ThreadController extends Controller
{
    public function index(Request $request): Response
    {
        $threads = Thread::query()
            ->with(['user:id,name,username', 'tags:id,name,slug'])
            ->withCount('likes')
            ->when($request->user(), function ($query, $user) {
                $query->withExists(['likes as is_liked' => fn($q) => $q->where('user_id', $user->id)])
                    ->withExists(['bookmarks as is_bookmarked' => fn($q) => $q->where('user_id', $user->id)]);
            })
            ->when($request->query('tag'), function ($query, $tagSlug) {
                $query->whereHas('tags', fn ($q) => $q->where('slug', $tagSlug));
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
            'tags' => \App\Models\Tag::select('id', 'name', 'slug')->withCount('threads')->get(),
            'activeTag' => $request->query('tag'),
            'search' => $request->query('search'),
        ]);
    }

    public function profile(Request $request): Response
    {
        $user = $request->user()->loadCount(['threads', 'comments']);

        $threads = $user->threads()
            ->with('tags:id,name,slug')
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
            'tags' => \App\Models\Tag::select('id', 'name', 'slug')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
            'image' => ['nullable', 'image', 'max:2048'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
        ]);

        $imageUrl = null;
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('threads', 'public');
            $imageUrl = Storage::url($path);
        }

        $thread = $request->user()->threads()->create([
            'title' => $validated['title'],
            'slug' => Str::slug($validated['title']) . '-' . Str::random(6),
            'body' => $validated['body'],
            'image_url' => $imageUrl,
            'last_activity_at' => now(),
        ]);

        if (!empty($validated['tags'])) {
            $tagIds = [];
            foreach ($validated['tags'] as $tagName) {
                $tagName = trim($tagName);
                if ($tagName !== '') {
                    $tag = \App\Models\Tag::firstOrCreate(
                        ['slug' => Str::slug($tagName)],
                        ['name' => $tagName]
                    );
                    $tagIds[] = $tag->id;
                }
            }
            if (!empty($tagIds)) {
                $thread->tags()->sync($tagIds);
            }
        }

        $thread->load([
            'user:id,name,username,avatar',
            'tags:id,name,slug',
        ]);

        return redirect()->route('threads.show', $thread);
    }

    public function edit(Thread $thread): Response
    {
        $this->authorize('update', $thread);

        $thread->load('tags:id,name,slug');

        return Inertia::render('threads/edit', [
            'thread' => $thread,
            'tags' => \App\Models\Tag::select('id', 'name', 'slug')->get(),
        ]);
    }

    public function update(Request $request, Thread $thread)
    {
        $this->authorize('update', $thread);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
            'image' => ['nullable', 'image', 'max:2048'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
        ]);

        $imageUrl = $thread->image_url;
        if ($request->hasFile('image')) {
            // Delete old image if exists
            if ($thread->image_url) {
                Storage::delete(str_replace('/storage/', '', $thread->image_url));
            }
            $path = $request->file('image')->store('threads', 'public');
            $imageUrl = Storage::url($path);
        }

        $thread->update([
            'title' => $validated['title'],
            'body' => $validated['body'],
            'image_url' => $imageUrl,
            'last_activity_at' => now(),
        ]);

        if (!empty($validated['tags'])) {
            $tagIds = [];
            foreach ($validated['tags'] as $tagName) {
                $tagName = trim($tagName);
                if ($tagName !== '') {
                    $tag = \App\Models\Tag::firstOrCreate(
                        ['slug' => Str::slug($tagName)],
                        ['name' => $tagName]
                    );
                    $tagIds[] = $tag->id;
                }
            }
            $thread->tags()->sync($tagIds);
        } else {
            $thread->tags()->sync([]);
        }

        return redirect()->route('threads.show', $thread);
    }

    public function destroy(Thread $thread)
    {
        $this->authorize('delete', $thread);

        if ($thread->image_url) {
            Storage::delete(str_replace('/storage/', '', $thread->image_url));
        }

        $thread->delete();

        return redirect()->route('home');
    }

    public function show(Thread $thread): Response
    {
        $thread->increment('views_count');

        $thread->load([
            'user:id,name,username,avatar',
            'tags:id,name,slug',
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

    public function bookmarks(Request $request): Response
    {
        $user = $request->user();
        $threads = $user->bookmarkedThreads()
            ->with([
                'user:id,name,username,avatar',
                'tags:id,name,slug',
            ])
            ->withCount(['comments', 'likes'])
            ->withExists([
                'likes as is_liked' => fn($q) => $q->where('user_id', $user->id),
                'bookmarks as is_bookmarked' => fn($q) => $q->where('user_id', $user->id),
            ])
            ->latest('thread_bookmarks.created_at')
            ->paginate(15);

        return Inertia::render('bookmarks/index', [
            'threads' => $threads,
        ]);
    }
}
