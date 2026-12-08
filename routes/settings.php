<?php

use App\Http\Controllers\Settings\AccountDeleteController;
use App\Http\Controllers\Settings\EmailUpdateController;
use App\Http\Controllers\Settings\PasswordController;
use App\Http\Controllers\Settings\ProfileController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::middleware('auth')->group(function () {
    Route::redirect('settings', 'settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('settings/profile', [ProfileController::class, 'update'])->middleware('throttle:20,1')->name('profile.update');

    // Email update with two-step OTP verification (old email -> new email)
    Route::post('settings/email/send-old-otp', [EmailUpdateController::class, 'sendOldEmailOtp'])->middleware('throttle:5,1')->name('email.send-old-otp');
    Route::post('settings/email/verify-old', [EmailUpdateController::class, 'verifyOldEmailOtp'])->middleware('throttle:10,1')->name('email.verify-old');
    Route::post('settings/email/send-otp', [EmailUpdateController::class, 'sendOtp'])->middleware('throttle:5,1')->name('email.send-otp');
    Route::post('settings/email/verify', [EmailUpdateController::class, 'verifyOtp'])->middleware('throttle:10,1')->name('email.verify');

    // Account deletion with OTP verification
    Route::post('settings/account/send-otp', [AccountDeleteController::class, 'sendOtp'])->middleware('throttle:5,1')->name('account.send-otp');
    Route::delete('settings/account', [AccountDeleteController::class, 'destroy'])->middleware('throttle:10,1')->name('account.destroy');

    Route::get('settings/password', [PasswordController::class, 'edit'])->name('password.edit');
    Route::post('settings/password/verify', [PasswordController::class, 'verifyCurrent'])->middleware('throttle:10,1')->name('password.verify');
    Route::put('settings/password', [PasswordController::class, 'update'])->middleware('throttle:10,1')->name('password.update');

    Route::get('settings/appearance', function () {
        return Inertia::render('settings/appearance');
    })->name('appearance');
});