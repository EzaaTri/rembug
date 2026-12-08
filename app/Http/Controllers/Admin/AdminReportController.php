<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\ContentDeletedByAdmin;
use App\Models\AdminActivityLog;
use App\Models\CommentReport;
use App\Models\ThreadReport;
use App\Notifications\ContentDeletedByAdminNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminReportController extends Controller
{
    public function index(): Response
    {
        $reports = CommentReport::with([
            'user:id,name,username,avatar',
            'comment:id,thread_id,user_id,body,created_at',
            'comment.user:id,name,username,avatar',
            'comment.thread:id,title,slug',
        ])
            ->latest()
            ->paginate(15, ['*'], 'comment_page')
            ->withQueryString();

        $threadReports = ThreadReport::with([
            'user:id,name,username,avatar',
            'thread:id,user_id,title,slug,body,created_at',
            'thread.user:id,name,username,avatar',
        ])
            ->latest()
            ->paginate(15, ['*'], 'thread_page')
            ->withQueryString();

        return Inertia::render('admin/reports', [
            'reports' => $reports,
            'threadReports' => $threadReports,
        ]);
    }

    public function dismiss(Request $request, CommentReport $report): RedirectResponse
    {
        $reportId = (string) $report->id;
        $report->delete();

        AdminActivityLog::record(
            $request->user(),
            'report.dismiss_comment',
            'Mengabaikan laporan komentar.',
            'CommentReport',
            $reportId,
        );

        return back()->with('status', 'Laporan komentar berhasil diabaikan.');
    }

    public function deleteComment(Request $request, CommentReport $report): RedirectResponse
    {
        $comment = $report->comment;

        if ($comment) {
            $commentId = (string) $comment->id;
            $thread = $comment->thread;
            $owner = $comment->user;
            $actor = $request->user();
            $excerpt = Str::limit(trim(preg_replace('/\s+/', ' ', strip_tags((string) $comment->body)) ?? ''), 160);
            $threadTitle = $thread?->title ?? 'Utas';
            $threadSlug = $thread?->slug;

            $comment->deleteCascade();

            if ($owner && $owner->id !== $actor->id) {
                $owner->notify(new ContentDeletedByAdminNotification(
                    'komentar',
                    $threadTitle,
                    $threadSlug,
                    $actor->name,
                ));

                if ($owner->email) {
                    try {
                        Mail::to($owner->email)->send(new ContentDeletedByAdmin(
                            $owner->name,
                            'komentar',
                            $threadTitle,
                            $actor->name,
                            $excerpt !== '' ? $excerpt : null,
                        ));
                    } catch (\Throwable $e) {
                        Log::warning('Gagal mengirim email penghapusan komentar laporan: '.$e->getMessage());
                    }
                }
            }

            AdminActivityLog::record(
                $actor,
                'report.delete_comment',
                'Menghapus komentar yang dilaporkan.',
                'Comment',
                $commentId,
            );
        } else {
            $report->delete();
        }

        return back()->with('status', 'Komentar yang dilaporkan berhasil dihapus.');
    }

    public function dismissThreadReport(Request $request, ThreadReport $report): RedirectResponse
    {
        $threadTitle = $report->thread?->title ?? 'Utas';
        $reportId = (string) $report->id;
        $report->delete();

        AdminActivityLog::record(
            $request->user(),
            'report.dismiss_thread',
            "Mengabaikan laporan pada utas \"{$threadTitle}\".",
            'ThreadReport',
            $reportId,
        );

        return back()->with('status', 'Laporan utas berhasil diabaikan.');
    }

    public function deleteThread(Request $request, ThreadReport $report): RedirectResponse
    {
        if ($report->thread) {
            $threadTitle = $report->thread->title;
            $threadId = (string) $report->thread->id;
            $owner = $report->thread->user;
            $actor = $request->user();

            $commentIds = $report->thread->comments()->pluck('id');
            if ($commentIds->isNotEmpty()) {
                CommentReport::whereIn('comment_id', $commentIds)->delete();
            }
            $report->thread->reports()->delete();
            $report->thread->delete();

            if ($owner && $owner->id !== $actor->id) {
                $owner->notify(new ContentDeletedByAdminNotification(
                    'utas',
                    $threadTitle,
                    null,
                    $actor->name,
                ));

                if ($owner->email) {
                    try {
                        Mail::to($owner->email)->send(new ContentDeletedByAdmin(
                            $owner->name,
                            'utas',
                            $threadTitle,
                            $actor->name,
                        ));
                    } catch (\Throwable $e) {
                        Log::warning('Gagal mengirim email penghapusan utas laporan: '.$e->getMessage());
                    }
                }
            }

            AdminActivityLog::record(
                $actor,
                'report.delete_thread',
                "Menghapus utas yang dilaporkan: \"{$threadTitle}\".",
                'Thread',
                $threadId,
            );
        } else {
            $report->delete();
        }

        return back()->with('status', 'Utas yang dilaporkan berhasil dihapus.');
    }
}
