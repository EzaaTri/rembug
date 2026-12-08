<?php

namespace App\Http\Middleware;

use App\Models\CommentReport;
use App\Models\Tag;
use App\Models\ThreadReport;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        [$message, $author] = str(Inspiring::quotes()->random())->explode('-');

        return array_merge(parent::share($request), [
            ...parent::share($request),
            'name' => config('app.name'),
            'quote' => ['message' => trim($message), 'author' => trim($author)],
            'csrf_token' => csrf_token(),
            'flash' => [
                'status' => $request->session()->get('status'),
            ],
            'auth' => [
                'user' => $request->user(),
            ],
            'unreadNotificationsCount' => fn () => $request->user()?->unreadNotifications()->count() ?? 0,
            // Cache 5 menit agar query tag sidebar tidak dijalankan ulang di setiap halaman
            'sidebarTags' => fn () => Cache::remember('sidebar_tags', 300, fn () => Tag::query()
                ->select('id', 'name', 'slug')
                ->withCount('threads')
                ->orderByDesc('threads_count')
                ->orderBy('name')
                ->limit(15)
                ->get()),
            'adminPendingReportsCount' => fn () => $request->user()?->isStaff()
                ? CommentReport::count() + ThreadReport::count()
                : 0,
        ]);
    }
}
