<?php

namespace App\Http\Controllers;

use App\Models\Thread;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

class ThreadController extends Controller
{
    public function index(Request $request): Response
    {
        $threads = Thread::query()
            ->with(['user:id,name,username', 'tags:id,name,slug', 'images:id,thread_id,image_url'])
            ->withCount(['comments', 'likes'])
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
            ->when($request->query('sort') === 'popular', function ($query) {
                $query->orderByDesc('likes_count')->orderByDesc('views_count');
            })
            ->when($request->query('sort') === 'most_commented', function ($query) {
                $query->orderByDesc(\Illuminate\Support\Facades\DB::raw('(select count(*) from "comments" where "threads"."id" = "comments"."thread_id" and "comments"."deleted_at" is null)'));
            })
            ->when($request->query('sort') === 'oldest', function ($query) {
                $query->orderBy('created_at', 'asc');
            })
            ->when($request->query('sort') === 'pinned', function ($query) {
                $query->where('is_pinned', true)->orderByDesc('last_activity_at');
            })
            ->when(!$request->query('sort') || $request->query('sort') === 'latest', function ($query) {
                $query->orderByDesc('is_pinned')->orderByDesc('last_activity_at');
            })
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('threads/index', [
            'threads' => $threads,
            'tags' => \App\Models\Tag::select('id', 'name', 'slug')->withCount('threads')->get(),
            'activeTag' => $request->query('tag'),
            'search' => $request->query('search'),
            'sort' => $request->query('sort', 'latest'),
        ]);
    }

    public function apiIndex(Request $request)
    {
        $threads = Thread::query()
            ->with(['user:id,name,username', 'tags:id,name,slug', 'images:id,thread_id,image_url'])
            ->withCount(['comments', 'likes'])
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
            ->when($request->query('sort') === 'popular', function ($query) {
                $query->orderByDesc('likes_count')->orderByDesc('views_count');
            })
            ->when($request->query('sort') === 'most_commented', function ($query) {
                $query->orderByDesc(\Illuminate\Support\Facades\DB::raw('(select count(*) from "comments" where "threads"."id" = "comments"."thread_id" and "comments"."deleted_at" is null)'));
            })
            ->when($request->query('sort') === 'oldest', function ($query) {
                $query->orderBy('created_at', 'asc');
            })
            ->when($request->query('sort') === 'pinned', function ($query) {
                $query->where('is_pinned', true)->orderByDesc('last_activity_at');
            })
            ->when(!$request->query('sort') || $request->query('sort') === 'latest', function ($query) {
                $query->orderByDesc('is_pinned')->orderByDesc('last_activity_at');
            })
            ->paginate(15);

        return response()->json($threads);
    }

    public function apiSearch(Request $request)
    {
        $search = $request->query('q');
        $limit = $request->query('limit', 5);

        if (!$search) {
            return response()->json(['data' => []]);
        }

        $threads = Thread::query()
            ->with(['user:id,name,username'])
            ->where(function ($q) use ($search) {
                $q->where('title', 'ILIKE', '%' . $search . '%')
                    ->orWhere('body', 'ILIKE', '%' . $search . '%');
            })
            ->latest('last_activity_at')
            ->limit($limit)
            ->get();

        return response()->json(['data' => $threads]);
    }

    public function profile(Request $request): Response
    {
        $user = $request->user()->loadCount(['threads', 'comments', 'likedThreads', 'bookmarkedThreads']);

        $threads = $user->threads()
            ->with('tags:id,name,slug')
            ->latest('last_activity_at')
            ->limit(10)
            ->get();

        $stats = [
            'threads_count' => $user->threads_count,
            'comments_count' => $user->comments_count,
            'likes_count' => $user->liked_threads_count,
            'bookmarks_count' => $user->bookmarked_threads_count,
            'total_views' => $user->threads()->sum('views_count'),
            'member_since' => $user->created_at->format('F Y'),
        ];

        return Inertia::render('profile', [
            'user' => $user,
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
            'images' => ['nullable', 'array', 'max:10'],
            'images.*' => ['image', 'max:2048'],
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
            'body' => $this->sanitizeHtml($validated['body']),
            'image_url' => $imageUrl,
            'last_activity_at' => now(),
        ]);

        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $index => $file) {
                $path = $file->store('threads', 'public');
                $url = Storage::url($path);
                $thread->images()->create(['image_url' => $url]);
                if ($index === 0 && !$thread->image_url) {
                    $thread->update(['image_url' => $url]);
                }
            }
        }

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

        $thread->load(['tags:id,name,slug', 'images:id,thread_id,image_url']);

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
            'images' => ['nullable', 'array', 'max:10'],
            'images.*' => ['image', 'max:2048'],
            'deleted_images' => ['nullable', 'array'],
            'deleted_images.*' => ['integer'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
        ]);

        // Handle deleted existing images
        if (!empty($validated['deleted_images'])) {
            $toDelete = $thread->images()->whereIn('id', $validated['deleted_images'])->get();
            foreach ($toDelete as $img) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $img->image_url));
                $img->delete();
            }
        }

        $imageUrl = $thread->image_url;
        if ($request->hasFile('image')) {
            // Delete old image if exists
            if ($thread->image_url) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $thread->image_url));
            }
            $path = $request->file('image')->store('threads', 'public');
            $imageUrl = Storage::url($path);
        }

        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $path = $file->store('threads', 'public');
                $url = Storage::url($path);
                $thread->images()->create(['image_url' => $url]);
            }
        }

        // Sync primary image_url from remaining images if needed
        $firstImage = $thread->images()->first();
        if (!$request->hasFile('image')) {
            $imageUrl = $firstImage ? $firstImage->image_url : null;
        }

        $thread->update([
            'title' => $validated['title'],
            'body' => $this->sanitizeHtml($validated['body']),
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
            Storage::disk('public')->delete(str_replace('/storage/', '', $thread->image_url));
        }

        foreach ($thread->images as $img) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $img->image_url));
        }

        $thread->delete();

        if (str_contains(url()->previous(), '/profile')) {
            return redirect()->route('profile');
        }

        return redirect()->route('home');
    }

    public function uploadImage(Request $request)
    {
        $request->validate([
            'image' => ['required', 'image', 'max:2048'],
        ]);

        $path = $request->file('image')->store('threads/content', 'public');
        $url = Storage::url($path);

        return response()->json(['url' => $url]);
    }

    public function show(Thread $thread): Response
    {
        $thread->increment('views_count');

        $thread->load([
            'user:id,name,username,avatar',
            'tags:id,name,slug',
            'images:id,thread_id,image_url',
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

    private function sanitizeHtml(string $html): string
    {
        $config = (new HtmlSanitizerConfig())
            ->allowSafeElements()
            ->allowRelativeLinks()
            ->allowRelativeMedias()
            ->allowElement('img', ['src', 'alt', 'title', 'class', 'width', 'height']);

        $sanitizer = new HtmlSanitizer($config);
        return $sanitizer->sanitize($html);
    }

    public function bookmarks(Request $request): Response
    {
        $user = $request->user();
        $threads = $user->bookmarkedThreads()
            ->with([
                'user:id,name,username,avatar',
                'tags:id,name,slug',
                'images:id,thread_id,image_url',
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
