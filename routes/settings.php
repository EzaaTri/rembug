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
    Route::patch('settings/profile', [ProfileController::class, 'update'])->name('profile.update');

    // Email update with OTP verification
    Route::post('settings/email/send-otp', [EmailUpdateController::class, 'sendOtp'])->name('email.send-otp');
    Route::post('settings/email/verify', [EmailUpdateController::class, 'verifyOtp'])->name('email.verify');

    // Account deletion with OTP verification
    Route::post('settings/account/send-otp', [AccountDeleteController::class, 'sendOtp'])->name('account.send-otp');
    Route::delete('settings/account', [AccountDeleteController::class, 'destroy'])->name('account.destroy');

    Route::get('settings/password', [PasswordController::class, 'edit'])->name('password.edit');
    Route::post('settings/password/verify', [PasswordController::class, 'verifyCurrent'])->name('password.verify');
    Route::put('settings/password', [PasswordController::class, 'update'])->name('password.update');

    Route::get('settings/appearance', function () {
        return Inertia::render('settings/appearance');
    })->name('appearance');
});