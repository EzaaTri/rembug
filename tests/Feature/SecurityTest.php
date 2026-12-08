<?php

use App\Models\OtpCode;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('responses include security headers', function () {
    $response = $this->get('/');

    $response->assertHeader('X-Frame-Options', 'SAMEORIGIN')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        ->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
});

test('generated OTP codes are always 6-digit numeric strings', function () {
    for ($i = 0; $i < 20; $i++) {
        $code = OtpCode::generateCode();
        expect($code)->toMatch('/^\d{6}$/');
    }
});

test('otp verification route is rate limited against brute force', function () {
    $user = User::factory()->unverified()->create();

    for ($i = 0; $i < 10; $i++) {
        $this->post('/register/verify-otp', [
            'email' => $user->email,
            'code' => '000000',
        ]);
    }

    $this->post('/register/verify-otp', [
        'email' => $user->email,
        'code' => '000000',
    ])->assertStatus(429);
});

test('thread image upload rejects non-allowed extensions like svg', function () {
    Storage::fake('public');
    $user = User::factory()->create();

    $svgFile = UploadedFile::fake()->create('malicious.svg', 10, 'image/svg+xml');

    $this->actingAs($user)
        ->postJson(route('threads.upload-image'), [
            'image' => $svgFile,
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors('image');
});

test('unknown web pages render custom inertia 404 error page', function () {
    $response = $this->get('/halaman-yang-tidak-ada-sama-sekali');

    $response->assertStatus(404);
    expect($response->getContent())->toContain('&quot;component&quot;:&quot;error&quot;');
});

test('deleting a user as superadmin sends notification email to deleted user', function () {
    \Illuminate\Support\Facades\Mail::fake();

    $superadmin = User::factory()->create(['role' => User::ROLE_SUPERADMIN]);
    $target = User::factory()->create(['email' => 'deleted@example.com']);

    $this->actingAs($superadmin)
        ->delete(route('admin.users.destroy', $target))
        ->assertRedirect();

    expect($target->fresh())->toBeNull();
    \Illuminate\Support\Facades\Mail::assertQueued(\App\Mail\AccountDeletedByAdmin::class, function ($mail) {
        return $mail->hasTo('deleted@example.com');
    });
});

test('registration rejects passwords without both letters and numbers', function () {
    $this->post('/register', [
        'name' => 'Test User',
        'email' => 'weakpass@gmail.com',
        'password' => 'onlyletters',
        'password_confirmation' => 'onlyletters',
    ])->assertSessionHasErrors('password');

    $this->post('/register', [
        'name' => 'Test User',
        'email' => 'weakpass2@gmail.com',
        'password' => '12345678',
        'password_confirmation' => '12345678',
    ])->assertSessionHasErrors('password');
});

test('login with remember me sets remember token on user', function () {
    $user = User::factory()->create(['remember_token' => null]);

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
        'remember' => true,
    ]);

    $this->assertAuthenticatedAs($user);
    expect($user->fresh()->remember_token)->not->toBeNull();
});
