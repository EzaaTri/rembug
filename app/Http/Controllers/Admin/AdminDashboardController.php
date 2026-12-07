<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\Comment;
use App\Models\CommentReport;
use App\Models\Tag;
use App\Models\Thread;
use App\Models\ThreadReport;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $now = CarbonImmutable::now();
        $sevenDaysAgo = $now->subDays(6)->startOfDay();

        // Susun data aktivitas 7 hari terakhir (kompatibel PostgreSQL dan SQLite)
        $threadsLast7d = Thread::where('created_at', '>=', $sevenDaysAgo)->get(['created_at']);
        $commentsLast7d = Comment::where('created_at', '>=', $sevenDaysAgo)->get(['created_at']);

        $threadsByDay = $threadsLast7d->countBy(fn ($item) => $item->created_at->format('Y-m-d'));
        $commentsByDay = $commentsLast7d->countBy(fn ($item) => $item->created_at->format('Y-m-d'));

        $dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        $monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

        $activitySeries = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = $now->subDays($i);
            $key = $day->format('Y-m-d');
            $activitySeries[] = [
                'date' => $key,
                'label' => $dayNames[$day->dayOfWeek],
                'fullLabel' => $day->day.' '.$monthNames[$day->month - 1],
                'threads' => (int) ($threadsByDay[$key] ?? 0),
                'comments' => (int) ($commentsByDay[$key] ?? 0),
            ];
        }

        $recentCommentReports = CommentReport::with([
            'user:id,name,username,avatar',
            'comment:id,thread_id,user_id,body',
            'comment.thread:id,title,slug',
        ])
            ->latest()
            ->take(5)
            ->get()
            ->map(fn (CommentReport $report) => [
                'id' => 'comment-'.$report->id,
                'type' => 'comment',
                'reason' => $report->reason,
                'created_at' => $report->created_at?->toISOString(),
                'user' => $report->user ? [
                    'id' => $report->user->id,
                    'name' => $report->user->name,
                    'username' => $report->user->username,
                ] : null,
                'summary' => $report->comment?->body ?? 'Komentar sudah dihapus',
                'thread' => $report->comment?->thread ? [
                    'title' => $report->comment->thread->title,
                    'slug' => $report->comment->thread->slug,
                ] : null,
            ]);

        $recentThreadReports = ThreadReport::with([
            'user:id,name,username,avatar',
            'thread:id,title,slug',
        ])
            ->latest()
            ->take(5)
            ->get()
            ->map(fn (ThreadReport $report) => [
                'id' => 'thread-'.$report->id,
                'type' => 'thread',
                'reason' => $report->reason,
                'created_at' => $report->created_at?->toISOString(),
                'user' => $report->user ? [
                    'id' => $report->user->id,
                    'name' => $report->user->name,
                    'username' => $report->user->username,
                ] : null,
                'summary' => $report->thread?->title ?? 'Utas sudah dihapus',
                'thread' => $report->thread ? [
                    'title' => $report->thread->title,
                    'slug' => $report->thread->slug,
                ] : null,
            ]);

        $recentReports = $recentCommentReports
            ->concat($recentThreadReports)
            ->sortByDesc('created_at')
            ->take(5)
            ->values();

        $threadReportsCount = ThreadReport::count();
        $commentReportsCount = CommentReport::count();

        $recentLogs = $request->user()->isSuperAdmin()
            ? AdminActivityLog::with('admin:id,name,username')
                ->latest('created_at')
                ->take(5)
                ->get()
                ->map(fn (AdminActivityLog $log) => [
                    'id' => $log->id,
                    'action' => $log->action,
                    'description' => $log->description,
                    'created_at' => $log->created_at?->toISOString(),
                    'admin' => $log->admin ? [
                        'name' => $log->admin->name,
                        'username' => $log->admin->username,
                    ] : null,
                ])
            : [];

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'users' => User::count(),
                'users_7d' => User::where('created_at', '>=', $sevenDaysAgo)->count(),
                'admins' => User::whereIn('role', [User::ROLE_ADMIN, User::ROLE_SUPERADMIN])->count(),
                'banned_users' => User::whereNotNull('banned_at')->count(),
                'threads' => Thread::count(),
                'threads_7d' => $threadsLast7d->count(),
                'pinned_threads' => Thread::where('is_pinned', true)->count(),
                'locked_threads' => Thread::where('is_locked', true)->count(),
                'comments' => Comment::count(),
                'comments_7d' => $commentsLast7d->count(),
                'tags' => Tag::count(),
                'reports' => $threadReportsCount + $commentReportsCount,
                'thread_reports' => $threadReportsCount,
                'comment_reports' => $commentReportsCount,
            ],
            'activitySeries' => $activitySeries,
            'topTags' => Tag::withCount('threads')
                ->orderByDesc('threads_count')
                ->orderBy('name')
                ->take(5)
                ->get(['id', 'name', 'slug']),
            'recentThreads' => Thread::with('user:id,name,username,avatar')
                ->withCount('comments')
                ->latest()
                ->take(5)
                ->get(['id', 'user_id', 'title', 'slug', 'is_pinned', 'is_locked', 'created_at']),
            'recentReports' => $recentReports,
            'recentLogs' => $recentLogs,
        ]);
    }
}
