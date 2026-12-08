<?php

namespace App\Http\Controllers;

use App\Events\BestAnswerUpdated;
use App\Models\Comment;
use App\Models\CommentReport;
use App\Models\Thread;
use App\Models\User;
use App\Notifications\UserMentionedNotification;
use App\Services\ImageOptimizer;
use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

class ThreadController extends Controller
{
    // Tampilkan daftar utas di beranda dengan filter tag, pencarian, urutan, dan waktu
    public function index(Request $request): Response
    {
        $threads = Thread::query()
            ->with(['user:id,name,username,avatar', 'tags:id,name,slug', 'images:id,thread_id,image_url'])
            ->withCount(['comments', 'likes'])
            ->when($request->user(), function ($query, $user) {
                $query->withExists(['likes as is_liked' => fn($q) => $q->where('user_id', $user->id)])
                    ->withExists(['bookmarks as is_bookmarked' => fn($q) => $q->where('user_id', $user->id)]);
            })
            ->when($request->query('tag'), function ($query, $tagSlug) {
                $query->whereHas('tags', fn ($q) => $q->where('slug', $tagSlug));
            })
            ->when($request->query('search'), function ($query, $search) {
                $like = '%' . mb_strtolower($search) . '%';
                $query->where(function ($q) use ($like) {
                    $q->whereRaw('LOWER(title) LIKE ?', [$like])
                        ->orWhereRaw('LOWER(body) LIKE ?', [$like]);
                });
            })
            ->tap(fn ($query) => $this->applyPeriodFilter($query, $request->query('period')))
            ->when($request->query('sort') === 'popular', function ($query) {
                $query->orderByDesc('likes_count')->orderByDesc('views_count');
            })
            ->when($request->query('sort') === 'most_commented', function ($query) {
                $query->orderByDesc(\Illuminate\Support\Facades\DB::raw('(select count(*) from "comments" where "threads"."id" = "comments"."thread_id" and "comments"."deleted_at" is null)'));
            })
            ->when($request->query('sort') === 'oldest', function ($query) {
                $query->orderBy('created_at', 'asc');
            })
            ->when($request->query('sort') === 'unanswered', function ($query) {
                $query->doesntHave('comments')->orderByDesc('created_at');
            })
            ->when($request->query('sort') === 'solved', function ($query) {
                $query->whereNotNull('best_comment_id')->orderByDesc('last_activity_at');
            })
            ->when($request->query('sort') === 'pinned', function ($query) {
                $query->where('is_pinned', true)->orderByDesc('last_activity_at');
            })
            ->when(!$request->query('sort') || $request->query('sort') === 'latest', function ($query) {
                $query->orderByDesc('is_pinned')->orderByDesc('last_activity_at');
            })
            ->paginate(15)
            ->withQueryString();

        $trendingThreads = Thread::query()
            ->with(['user:id,name,username,avatar'])
            ->withCount(['comments', 'likes'])
            ->orderByDesc('likes_count')
            ->orderByDesc('threads.comments_count')
            ->orderByDesc('last_activity_at')
            ->limit(4)
            ->get(['id', 'user_id', 'title', 'slug', 'last_activity_at']);

        return Inertia::render('threads/index', [
            'threads' => $threads,
            'tags' => \App\Models\Tag::select('id', 'name', 'slug')
                ->withCount('threads')
                ->orderByDesc('threads_count')
                ->orderBy('name')
                ->get(),
            'trendingThreads' => $trendingThreads,
            'activeTag' => $request->query('tag'),
            'search' => $request->query('search'),
            'sort' => $request->query('sort', 'latest'),
            'period' => $request->query('period', 'all'),
        ]);
    }

    // Endpoint JSON untuk infinite scroll daftar utas
    public function apiIndex(Request $request)
    {
        $threads = Thread::query()
            ->with(['user:id,name,username,avatar', 'tags:id,name,slug', 'images:id,thread_id,image_url'])
            ->withCount(['comments', 'likes'])
            ->when($request->user(), function ($query, $user) {
                $query->withExists(['likes as is_liked' => fn($q) => $q->where('user_id', $user->id)])
                    ->withExists(['bookmarks as is_bookmarked' => fn($q) => $q->where('user_id', $user->id)]);
            })
            ->when($request->query('tag'), function ($query, $tagSlug) {
                $query->whereHas('tags', fn ($q) => $q->where('slug', $tagSlug));
            })
            ->when($request->query('search'), function ($query, $search) {
                $like = '%' . mb_strtolower($search) . '%';
                $query->where(function ($q) use ($like) {
                    $q->whereRaw('LOWER(title) LIKE ?', [$like])
                        ->orWhereRaw('LOWER(body) LIKE ?', [$like]);
                });
            })
            ->tap(fn ($query) => $this->applyPeriodFilter($query, $request->query('period')))
            ->when($request->query('sort') === 'popular', function ($query) {
                $query->orderByDesc('likes_count')->orderByDesc('views_count');
            })
            ->when($request->query('sort') === 'most_commented', function ($query) {
                $query->orderByDesc(\Illuminate\Support\Facades\DB::raw('(select count(*) from "comments" where "threads"."id" = "comments"."thread_id" and "comments"."deleted_at" is null)'));
            })
            ->when($request->query('sort') === 'oldest', function ($query) {
                $query->orderBy('created_at', 'asc');
            })
            ->when($request->query('sort') === 'unanswered', function ($query) {
                $query->doesntHave('comments')->orderByDesc('created_at');
            })
            ->when($request->query('sort') === 'solved', function ($query) {
                $query->whereNotNull('best_comment_id')->orderByDesc('last_activity_at');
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

    // Endpoint JSON untuk pratinjau pencarian cepat utas
    public function apiSearch(Request $request)
    {
        $search = $request->query('q');
        $limit = $request->query('limit', 5);

        if (!$search) {
            return response()->json(['data' => []]);
        }

        $threads = Thread::query()
            ->with(['user:id,name,username,avatar'])
            ->where(function ($q) use ($search) {
                $q->where('title', 'ILIKE', '%' . $search . '%')
                    ->orWhere('body', 'ILIKE', '%' . $search . '%');
            })
            ->latest('last_activity_at')
            ->limit($limit)
            ->get();

        return response()->json(['data' => $threads]);
    }

    public function create(): Response
    {
        return Inertia::render('threads/create', [
            'tags' => \App\Models\Tag::select('id', 'name', 'slug')->get(),
        ]);
    }

    // Simpan utas baru beserta gambar, tag, dan notifikasi @mention
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'images' => ['nullable', 'array', 'max:10'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
        ]);

        $imageUrl = null;
        if ($request->hasFile('image')) {
            $path = ImageOptimizer::store($request->file('image'), 'threads', 1600, 82);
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
                $path = ImageOptimizer::store($file, 'threads', 1600, 82);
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

        $this->notifyMentionedUsers($thread, $thread->body, '', $request->user());
        Cache::forget('sidebar_tags');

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

    // Perbarui utas milik pengguna
    public function update(Request $request, Thread $thread)
    {
        $this->authorize('update', $thread);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'images' => ['nullable', 'array', 'max:10'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'deleted_images' => ['nullable', 'array'],
            'deleted_images.*' => ['uuid'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
        ]);

        // Hapus gambar lama yang dipilih untuk dihapus
        if (!empty($validated['deleted_images'])) {
            $toDelete = $thread->images()->whereIn('id', $validated['deleted_images'])->get();
            foreach ($toDelete as $img) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $img->image_url));
                $img->delete();
            }
        }

        $imageUrl = $thread->image_url;
        if ($request->hasFile('image')) {
            // Hapus gambar utama lama jika ada
            if ($thread->image_url) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $thread->image_url));
            }
            $path = ImageOptimizer::store($request->file('image'), 'threads', 1600, 82);
            $imageUrl = Storage::url($path);
        }

        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $path = ImageOptimizer::store($file, 'threads', 1600, 82);
                $url = Storage::url($path);
                $thread->images()->create(['image_url' => $url]);
            }
        }

        // Sinkronkan gambar utama dari sisa gambar yang ada
        $firstImage = $thread->images()->first();
        if (!$request->hasFile('image')) {
            $imageUrl = $firstImage ? $firstImage->image_url : null;
        }

        $previousBody = (string) $thread->body;

        $thread->update([
            'title' => $validated['title'],
            'body' => $this->sanitizeHtml($validated['body']),
            'image_url' => $imageUrl,
            'last_activity_at' => now(),
        ]);

        $this->notifyMentionedUsers($thread, $thread->body, $previousBody, $request->user());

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
        Cache::forget('sidebar_tags');

        return redirect()->route('threads.show', $thread);
    }

    // Hapus utas beserta seluruh file gambarnya
    public function destroy(Thread $thread)
    {
        $this->authorize('delete', $thread);

        if ($thread->image_url) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $thread->image_url));
        }

        foreach ($thread->images as $img) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $img->image_url));
        }

        $commentIds = $thread->comments()->pluck('id');
        if ($commentIds->isNotEmpty()) {
            CommentReport::whereIn('comment_id', $commentIds)->delete();
        }
        $thread->reports()->delete();
        $thread->delete();
        Cache::forget('sidebar_tags');

        $previous = url()->previous();
        if (str_contains($previous, '/profile') || str_contains($previous, '/u/')) {
            return redirect()->back();
        }

        return redirect()->route('home');
    }

    public function uploadImage(Request $request)
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
        ]);

        $path = ImageOptimizer::store($request->file('image'), 'threads/content', 1600, 82);
        $url = Storage::url($path);

        return response()->json(['url' => $url]);
    }

    // Tampilkan halaman detail utas beserta komentar bersarang dan metadata SEO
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

        $plainDescription = Str::limit(
            trim(preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($thread->body), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? ''),
            160
        );
        $ogImage = $thread->image_url
            ?? $thread->images->first()?->image_url
            ?? '/favicon.png';

        return Inertia::render('threads/show', [
            'thread' => $thread,
            'seo' => [
                'title' => $thread->title,
                'description' => $plainDescription,
                'image' => url($ogImage),
                'url' => route('threads.show', $thread),
            ],
        ]);
    }

    // Toggle solusi terbaik (hanya pemilik utas atau staf)
    public function markBestAnswer(Request $request, Thread $thread, Comment $comment)
    {
        if ($thread->user_id !== $request->user()->id && !$request->user()->isStaff()) {
            abort(403);
        }

        if ($comment->thread_id !== $thread->id) {
            abort(404);
        }

        $nextBestId = $thread->best_comment_id === $comment->id ? null : $comment->id;
        $thread->update(['best_comment_id' => $nextBestId]);

        try {
            broadcast(new BestAnswerUpdated((string) $thread->id, $nextBestId ? (string) $nextBestId : null));
        } catch (BroadcastException $e) {
            Log::warning('Broadcast solusi terbaik gagal: '.$e->getMessage());
        }

        if ($request->expectsJson()) {
            return response()->json(['best_comment_id' => $nextBestId]);
        }

        return back();
    }

    // Kirim notifikasi ke pengguna baru yang di-mention (@username) di isi utas
    private function notifyMentionedUsers(Thread $thread, string $newHtml, string $oldHtml, User $actor): void
    {
        $newPlain = html_entity_decode(strip_tags($newHtml), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $oldPlain = html_entity_decode(strip_tags($oldHtml), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        $extract = static function (string $text): array {
            if (! preg_match_all('/(?<!\w)@([a-zA-Z0-9_.-]{2,30})/', $text, $matches)) {
                return [];
            }

            return array_values(array_unique(array_map('strtolower', $matches[1])));
        };

        $newUsernames = array_diff($extract($newPlain), $extract($oldPlain));
        if (empty($newUsernames)) {
            return;
        }

        $mentionedUsers = User::query()
            ->whereNull('banned_at')
            ->whereIn(DB::raw('LOWER(username)'), $newUsernames)
            ->where('id', '!=', $actor->id)
            ->limit(10)
            ->get();

        foreach ($mentionedUsers as $mentionedUser) {
            $mentionedUser->notify(new UserMentionedNotification(
                $thread->slug,
                $thread->title,
                $actor->name
            ));
        }
    }

    // Filter utas berdasarkan rentang waktu pembuatan
    private function applyPeriodFilter($query, ?string $period): void
    {
        match ($period) {
            'today' => $query->where('created_at', '>=', now()->startOfDay()),
            'week' => $query->where('created_at', '>=', now()->startOfWeek()),
            'month' => $query->where('created_at', '>=', now()->startOfMonth()),
            'year' => $query->where('created_at', '>=', now()->startOfYear()),
            default => null,
        };
    }

    // Bersihkan HTML konten utas untuk mencegah XSS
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
