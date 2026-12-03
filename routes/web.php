<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\ThreadController;

Route::get('/', [ThreadController::class, 'index'])->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('profile', [ThreadController::class, 'profile'])->name('profile');

    Route::get('/threads/create', [ThreadController::class, 'create'])->name('threads.create');
    Route::post('/threads', [ThreadController::class, 'store'])->name('threads.store');
});

Route::get('/threads/{thread}', [ThreadController::class, 'show'])->name('threads.show');

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
