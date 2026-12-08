<?php

use App\Models\OtpCode;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

test('profile page is displayed', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->get('/settings/profile');

    $response->assertOk();
});

test('profile information can be updated', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch('/settings/profile', [
            'name' => 'Test User',
            'username' => $user->username,
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect('/profile');

    $user->refresh();

    expect($user->name)->toBe('Test User');
});

test('profile avatar, username, and bio can be updated', function () {
    Storage::fake('public');
    $user = User::factory()->create();

    $this->actingAs($user)
        ->patch('/settings/profile', [
            'name' => 'Nama Baru',
            'username' => 'nama_baru',
            'bio' => 'Saya suka berdiskusi di Rembug.',
            'avatar' => UploadedFile::fake()->image('avatar.png', 300, 300),
            'banner' => UploadedFile::fake()->image('banner.png', 1200, 400),
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/profile');

    $user->refresh();

    expect($user->name)->toBe('Nama Baru')
        ->and($user->username)->toBe('nama_baru')
        ->and($user->bio)->toBe('Saya suka berdiskusi di Rembug.')
        ->and($user->avatar)->toStartWith('/storage/avatars/')
        ->and($user->banner)->toStartWith('/storage/banners/');

    Storage::disk('public')->assertExists(str_replace('/storage/', '', $user->avatar));
    Storage::disk('public')->assertExists(str_replace('/storage/', '', $user->banner));

    // Remove banner
    $this->actingAs($user)
        ->patch('/settings/profile', [
            'name' => 'Nama Baru',
            'username' => 'nama_baru',
            'remove_banner' => true,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/profile');

    expect($user->refresh()->banner)->toBeNull();
});

test('user can update email with two-step otp verification', function () {
    Mail::fake();
    $user = User::factory()->create();

    // Cannot send OTP to new email before verifying old email
    $this->actingAs($user)
        ->post('/settings/email/send-otp', [
            'new_email' => 'newemail@gmail.com',
        ])
        ->assertSessionHasErrors('new_email');

    // Step 1: Send & verify OTP to old email
    $this->actingAs($user)
        ->post('/settings/email/send-old-otp')
        ->assertSessionHasNoErrors();

    $oldOtp = OtpCode::where('email', $user->email)->latest()->first();
    expect($oldOtp)->not->toBeNull();

    $this->actingAs($user)
        ->post('/settings/email/verify-old', [
            'old_code' => $oldOtp->code,
        ])
        ->assertSessionHasNoErrors();

    // Non-gmail domain must be rejected
    $this->actingAs($user)
        ->post('/settings/email/send-otp', [
            'new_email' => 'newemail@yahoo.com',
        ])
        ->assertSessionHasErrors('new_email');

    // Step 2: Send & verify OTP to new gmail address
    $this->actingAs($user)
        ->post('/settings/email/send-otp', [
            'new_email' => 'newemail@gmail.com',
        ])
        ->assertSessionHasNoErrors();

    $newOtp = OtpCode::where('email', 'newemail@gmail.com')->latest()->first();
    expect($newOtp)->not->toBeNull();

    $this->actingAs($user)
        ->post('/settings/email/verify', [
            'code' => $newOtp->code,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/profile');

    $user->refresh();
    expect($user->email)->toBe('newemail@gmail.com');
    expect($user->email_verified_at)->not->toBeNull();
});

test('user can delete their account with otp verification', function () {
    Mail::fake();
    $user = User::factory()->create();

    // Send OTP
    $this->actingAs($user)
        ->post('/settings/account/send-otp')
        ->assertSessionHasNoErrors();

    $otp = OtpCode::where('email', $user->email)->first();
    expect($otp)->not->toBeNull();

    // Verify OTP and delete account
    $this->actingAs($user)
        ->delete('/settings/account', [
            'code' => $otp->code,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/');

    $this->assertGuest();
    expect($user->fresh())->toBeNull();
});

test('invalid otp cannot delete account', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from('/settings/profile')
        ->delete('/settings/account', [
            'code' => '000000',
        ])
        ->assertSessionHasErrors('code')
        ->assertRedirect('/settings/profile');

    expect($user->fresh())->not->toBeNull();
});
