<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\ThreadController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\ThreadLikeController;
use App\Http\Controllers\ThreadBookmarkController;
use App\Http\Controllers\ThreadReportController;
use App\Http\Controllers\CommentLikeController;
use App\Http\Controllers\CommentReportController;
use App\Http\Controllers\NotificationsController;
use App\Http\Controllers\UserProfileController;

Route::get('/', [ThreadController::class, 'index'])->name('home');
Route::get('/api/threads/search', [\App\Http\Controllers\ThreadController::class, 'apiSearch'])->middleware('throttle:60,1');
Route::get('/api/threads', [\App\Http\Controllers\ThreadController::class, 'apiIndex'])->middleware('throttle:60,1');
Route::get('/api/users/search', [UserProfileController::class, 'apiSearch'])->middleware('throttle:60,1')->name('api.users.search');

Route::middleware(['auth'])->group(function () {
    Route::get('/profile', [UserProfileController::class, 'me'])->name('profile');
    Route::get('/bookmarks', [ThreadController::class, 'bookmarks'])->name('bookmarks.index');
    Route::get('/notifications', [NotificationsController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/unread', [NotificationsController::class, 'unread'])->name('notifications.unread');
    Route::patch('/notifications/{notification}/read', [NotificationsController::class, 'markAsRead'])->name('notifications.mark-as-read');
    Route::delete('/notifications/mark-all-as-read', [NotificationsController::class, 'markAllAsRead'])->name('notifications.mark-all-as-read');
    Route::delete('/notifications/{notification}', [NotificationsController::class, 'destroy'])->name('notifications.destroy');

    Route::get('/threads/create', [ThreadController::class, 'create'])->name('threads.create');
    Route::post('/threads', [ThreadController::class, 'store'])->middleware('throttle:10,1')->name('threads.store');
    Route::get('/threads/{thread}/edit', [ThreadController::class, 'edit'])->name('threads.edit');
    Route::put('/threads/{thread}', [ThreadController::class, 'update'])->middleware('throttle:20,1')->name('threads.update');
    Route::delete('/threads/{thread}', [ThreadController::class, 'destroy'])->name('threads.destroy');
    Route::post('/threads/upload-image', [ThreadController::class, 'uploadImage'])->middleware('throttle:20,1')->name('threads.upload-image');
    Route::patch('/threads/{thread}/best-answer/{comment}', [ThreadController::class, 'markBestAnswer'])->middleware('throttle:30,1')->name('threads.best-answer');

    Route::post('/threads/{thread}/comments', [CommentController::class, 'store'])->middleware('throttle:20,1')->name('threads.comments.store');
    Route::delete('/comments/{comment}', [CommentController::class, 'destroy'])->name('comments.destroy');
    Route::patch('/comments/{comment}', [CommentController::class, 'update'])->middleware('throttle:20,1')->name('comments.update');

    Route::post('/threads/{thread}/like', [ThreadLikeController::class, 'store'])->middleware('throttle:60,1')->name('threads.like');
    Route::delete('/threads/{thread}/like', [ThreadLikeController::class, 'destroy'])->middleware('throttle:60,1')->name('threads.unlike');

    Route::post('/comments/{comment}/like', [CommentLikeController::class, 'store'])->middleware('throttle:60,1')->name('comments.like');
    Route::delete('/comments/{comment}/like', [CommentLikeController::class, 'destroy'])->middleware('throttle:60,1')->name('comments.unlike');
    Route::post('/comments/{comment}/report', [CommentReportController::class, 'store'])->middleware('throttle:10,1')->name('comments.report');

    Route::post('/threads/{thread}/bookmark', [ThreadBookmarkController::class, 'store'])->middleware('throttle:60,1')->name('threads.bookmark');
    Route::delete('/threads/{thread}/bookmark', [ThreadBookmarkController::class, 'destroy'])->middleware('throttle:60,1')->name('threads.unbookmark');
    Route::post('/threads/{thread}/report', [ThreadReportController::class, 'store'])->middleware('throttle:10,1')->name('threads.report');
});

Route::get('/threads/{thread}', [ThreadController::class, 'show'])->name('threads.show');
Route::get('/u/{key}', [UserProfileController::class, 'show'])->name('users.show');

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';
require __DIR__.'/auth.php';
