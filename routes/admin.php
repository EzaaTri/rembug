<?php

use App\Http\Controllers\Admin\AdminActivityLogController;
use App\Http\Controllers\Admin\AdminCommentController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminReportController;
use App\Http\Controllers\Admin\AdminTagController;
use App\Http\Controllers\Admin\AdminThreadController;
use App\Http\Controllers\Admin\AdminUserController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:admin,superadmin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');

        Route::get('/reports', [AdminReportController::class, 'index'])->name('reports.index');
        Route::delete('/reports/{report}', [AdminReportController::class, 'dismiss'])->name('reports.dismiss');
        Route::delete('/reports/{report}/comment', [AdminReportController::class, 'deleteComment'])->name('reports.delete-comment');
        Route::delete('/thread-reports/{report}', [AdminReportController::class, 'dismissThreadReport'])->name('thread-reports.dismiss');
        Route::delete('/thread-reports/{report}/thread', [AdminReportController::class, 'deleteThread'])->name('thread-reports.delete-thread');

        Route::get('/threads', [AdminThreadController::class, 'index'])->name('threads.index');
        Route::patch('/threads/{thread}/pin', [AdminThreadController::class, 'togglePin'])->name('threads.pin');
        Route::patch('/threads/{thread}/lock', [AdminThreadController::class, 'toggleLock'])->name('threads.lock');
        Route::delete('/threads/{thread}', [AdminThreadController::class, 'destroy'])->name('threads.destroy');

        Route::get('/comments', [AdminCommentController::class, 'index'])->name('comments.index');
        Route::delete('/comments/{comment}', [AdminCommentController::class, 'destroy'])->name('comments.destroy');

        Route::get('/tags', [AdminTagController::class, 'index'])->name('tags.index');
        Route::post('/tags', [AdminTagController::class, 'store'])->name('tags.store');
        Route::patch('/tags/{tag}', [AdminTagController::class, 'update'])->name('tags.update');
        Route::delete('/tags/{tag}', [AdminTagController::class, 'destroy'])->name('tags.destroy');

        Route::get('/users', [AdminUserController::class, 'index'])->name('users.index');
        Route::patch('/users/{user}/ban', [AdminUserController::class, 'toggleBan'])->name('users.ban');

        Route::middleware('role:superadmin')->group(function () {
            Route::patch('/users/{user}/role', [AdminUserController::class, 'updateRole'])->name('users.update-role');
            Route::delete('/users/{user}', [AdminUserController::class, 'destroy'])->name('users.destroy');
            Route::get('/activity-logs', [AdminActivityLogController::class, 'index'])->name('activity-logs.index');
        });
    });
