<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\CommentReport;
use App\Models\ThreadReport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
            $comment->delete();

            if ($thread && $thread->comments_count > 0) {
                $thread->decrement('comments_count');
            }

            AdminActivityLog::record(
                $request->user(),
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
            $report->thread->reports()->delete();
            $report->thread->delete();

            AdminActivityLog::record(
                $request->user(),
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
